import notifee, {
  AndroidImportance,
  AndroidForegroundServiceType,
  EventType,
} from "@notifee/react-native";
import { openChatOrQueue } from "./pendingNavigation";

const CHANNEL_ID = "kisan_live_chat";
const CHANNEL_NAME = "Live Customer Messages";
const SERVICE_CHANNEL_ID = "kisan_service";

/**
 * Initializes notification channels and requests permissions
 */
export async function setupChatNotificationChannel() {
  try {
    await notifee.requestPermission();

    await notifee.createChannel({
      id: CHANNEL_ID,
      name: CHANNEL_NAME,
      importance: AndroidImportance.HIGH,
      sound: "default",
      vibration: true,
      lights: true,
    });

    // Quiet channel for the persistent "running" notification
    await notifee.createChannel({
      id: SERVICE_CHANNEL_ID,
      name: "Background Service",
      importance: AndroidImportance.LOW,
    });
  } catch (error) {
    console.warn("Failed to setup chat notification channel:", error);
  }
}

/**
 * Starts the foreground service so polling keeps running in background.
 * Must be called while the app is in the foreground (Android 12+).
 */
export async function startChatForegroundService() {
  try {
    await notifee.displayNotification({
      id: "chat_service",
      title: "Kisan Admin",
      body: "Listening for new customer messages",
      android: {
        channelId: SERVICE_CHANNEL_ID,
        asForegroundService: true,
        ongoing: true,
        smallIcon: "ic_launcher",
        foregroundServiceTypes: [
          AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_DATA_SYNC,
        ],
        pressAction: { id: "default" },
      },
    });
  } catch (error) {
    console.warn("Failed to start foreground service:", error);
  }
}

export async function stopChatForegroundService() {
  try {
    await notifee.stopForegroundService();
  } catch (error) {
    console.warn("Failed to stop foreground service:", error);
  }
}

/**
 * Displays a notification for an incoming customer message (polling path)
 */
export async function showCustomerMessageNotification(conversation) {
  try {
    const customerTitle =
      conversation.customerName || conversation.customerPhone || "Customer";

    const messageText =
      conversation.lastMessage?.content || "Sent a new message";

    await notifee.displayNotification({
      id: String(conversation.id),
      title: `💬 ${customerTitle}`,
      body: messageText,
      data: {
        conversationId: String(conversation.id),
        title: customerTitle,
      },
      android: {
        channelId: CHANNEL_ID,
        importance: AndroidImportance.HIGH,
        sound: "default",
        vibrationPattern: [300, 500],
        pressAction: { id: "default" },
        smallIcon: "ic_launcher",
      },
      ios: { sound: "default" },
    });
  } catch (error) {
    console.warn("Failed to display chat notification:", error);
  }
}

/**
 * Registers foreground notification press listener
 */
export function registerForegroundNotificationListener() {
  return notifee.onForegroundEvent(({ type, detail }) => {
    if (type === EventType.PRESS) {
      openChatOrQueue(detail.notification?.data);
    }
  });
}