import { useEffect, useRef } from "react";
import { client } from "../client/client";
import { GET_WHATSAPP_CONVERSATIONS } from "../graphql/WhatsAppChat";
import {
  setupChatNotificationChannel,
  showCustomerMessageNotification,
  registerForegroundNotificationListener,
  startChatForegroundService,
  stopChatForegroundService,
} from "../services/chatNotificationService";
import { getActiveConversation } from "../services/activeChatTracker";

const CHAT_POLL_INTERVAL_MS = 8000; // Poll every 8 seconds

export function useChatNotificationWatcher(isEnabled = true) {
  const knownMessageIdsRef = useRef(new Set());
  const isInitialFetchRef = useRef(true);

  useEffect(() => {
    if (!isEnabled) return;

    let cancelled = false;
    let intervalId = null;
    let unsubscribeForeground = null;

    // Poll conversations to detect incoming customer messages
    const checkNewMessages = async () => {
      try {
        const { data } = await client.query({
          query: GET_WHATSAPP_CONVERSATIONS,
          variables: { first: 30 },
          fetchPolicy: "network-only",
        });

        const conversations = data?.whatsAppConversations || [];

        // On first run, record all existing message IDs so we don't notify for old messages
        if (isInitialFetchRef.current) {
          conversations.forEach((conv) => {
            if (conv?.lastMessage?.id) {
              knownMessageIdsRef.current.add(conv.lastMessage.id);
            }
          });
          isInitialFetchRef.current = false;
          return;
        }

        // Subsequent runs: check for new inbound messages
        for (const conv of conversations) {
          const lastMsg = conv?.lastMessage;
          if (!lastMsg?.id) continue;

          // If message is inbound (from customer) and has not been notified yet
          if (
            lastMsg.direction === "INBOUND" &&
            !knownMessageIdsRef.current.has(lastMsg.id)
          ) {
            knownMessageIdsRef.current.add(lastMsg.id);

            // Don't show notification if the admin is currently inside this chat thread
            const activeId = getActiveConversation();
            if (String(activeId) !== String(conv.id)) {
              await showCustomerMessageNotification(conv);
            }
          } else {
            knownMessageIdsRef.current.add(lastMsg.id);
          }
        }
      } catch (err) {
        // Silently catch network glitches during background polling
        console.debug("Chat notification watcher polling error:", err?.message);
      }
    };

    (async () => {
      // 1. Channels + permission
      await setupChatNotificationChannel();
      if (cancelled) return;

      // 2. Foreground service: keeps JS (and this polling) alive in background.
      //    Started while the app is visible, as Android 12+ requires.
      await startChatForegroundService();
      if (cancelled) return;

      // 3. Foreground notification press handler
      unsubscribeForeground = registerForegroundNotificationListener();

      // 4. Poll now, then every CHAT_POLL_INTERVAL_MS
      checkNewMessages();
      intervalId = setInterval(checkNewMessages, CHAT_POLL_INTERVAL_MS);
    })();

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
      unsubscribeForeground?.();
      stopChatForegroundService();
    };
  }, [isEnabled]);
}