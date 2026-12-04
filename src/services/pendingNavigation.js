import { navigationRef } from "../navigation/navigationRef";

const CHAT_ROUTE = "WhatsAppChatThread";

let pending = null;

// True only when the navigator is mounted AND the logged-in stack is showing
// (WhatsAppChatThread isn't registered while AuthStack is on screen).
function canOpenChat() {
  if (!navigationRef.isReady()) return false;
  const routeNames = navigationRef.getRootState()?.routeNames;
  return Array.isArray(routeNames) && routeNames.includes(CHAT_ROUTE);
}

function toParams(data) {
  if (!data?.conversationId) return null;
  return {
    conversationId: String(data.conversationId),
    title: data.title || "Chat",
  };
}

export const setPendingNav = (data) => {
  pending = toParams(data);
};

export const consumePendingNav = () => {
  const p = pending;
  pending = null;
  return p;
};

/**
 * Opens the chat thread now if possible, otherwise remembers it
 * so flushPendingNav() can open it once the navigator is ready.
 */
export function openChatOrQueue(data) {
  const params = toParams(data);
  if (!params) return;

  if (canOpenChat()) {
    navigationRef.navigate(CHAT_ROUTE, params);
  } else {
    pending = params;
  }
}

/**
 * Opens a queued chat target, if any, as soon as it can be opened.
 * Safe to call as often as you like.
 */
export function flushPendingNav() {
  if (!pending || !canOpenChat()) return;
  const params = pending;
  pending = null;
  navigationRef.navigate(CHAT_ROUTE, params);
}