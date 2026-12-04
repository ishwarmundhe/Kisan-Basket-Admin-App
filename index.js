/**
 * @format
 */
import { AppRegistry } from "react-native";
import {
  getMessaging,
  setBackgroundMessageHandler,
} from "@react-native-firebase/messaging";
import notifee, { AndroidImportance, EventType } from "@notifee/react-native";
import App from "./App";
import { name as appName } from "./app.json";
import { openChatOrQueue } from "./src/services/pendingNavigation";

const FCM_CHANNEL_ID = "kisan_fcm_chat";

// 1. FCM background / quit-state handler
try {
  const messaging = getMessaging();
  setBackgroundMessageHandler(messaging, async (remoteMessage) => {
    console.log("🔥 [FCM BACKGROUND MESSAGE]:", remoteMessage);

    // A message with a `notification` payload is already drawn by Android.
    // We only draw it ourselves for data-only messages.
    if (remoteMessage?.notification) return;

    const data = remoteMessage?.data || {};
    const conversationId = data.conversationId || data.threadId;
    const title = data.title || "New Customer Message";
    const body = data.body || "You received a new message";

    await notifee.createChannel({
      id: FCM_CHANNEL_ID,
      name: "Live Chat Notifications",
      importance: AndroidImportance.HIGH,
      sound: "default",
    });

    await notifee.displayNotification({
      // Same id as the polling notification, so the two replace each other
      id: conversationId ? String(conversationId) : undefined,
      title,
      body,
      data: {
        conversationId: conversationId ? String(conversationId) : "",
        title,
      },
      android: {
        channelId: FCM_CHANNEL_ID,
        importance: AndroidImportance.HIGH,
        pressAction: { id: "default" },
        smallIcon: "ic_launcher",
      },
    });
  });
} catch (error) {
  console.warn("Error registering FCM background handler:", error);
}

// 2. Tap on a Notifee notification while the app is in background / killed.
//    If the navigator isn't mounted yet, the target is queued and opened
//    from Navigation.jsx once it is ready.
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS) {
    openChatOrQueue(detail.notification?.data);
  }
});

// 3. Foreground service runner (keeps the JS runtime alive for polling)
notifee.registerForegroundService(() => new Promise(() => {}));

AppRegistry.registerComponent(appName, () => App);