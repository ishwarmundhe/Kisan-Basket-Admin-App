import { useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { ActivityIndicator, View, StyleSheet } from "react-native";
import { NavigationContainer, DarkTheme, DefaultTheme } from "@react-navigation/native";
import notifee from "@notifee/react-native";
import AuthStack from "./AuthStack";
import { AuthContext } from "../constant/AuthProvider";
import RootStackNavigator from "./RootStack";
import { useTheme } from "../constant/ThemeContext";
import { navigationRef } from "./navigationRef";
import { useChatNotificationWatcher } from "../hook/useChatNotificationWatcher";
import { initFCM } from "../services/fcmService";
import {
  flushPendingNav,
  openChatOrQueue,
} from "../services/pendingNavigation";

export default function Navigation() {
  const { token, isLoading } = useContext(AuthContext);
  const { theme } = useTheme();
  const launchNotificationHandledRef = useRef(false);

  // 1. Initialize Firebase Cloud Messaging (FCM)
  useEffect(() => {
    if (token) {
      const cleanupPromise = initFCM();
      return () => {
        cleanupPromise?.then?.((cleanup) => cleanup?.());
      };
    }
  }, [token]);

  // 2. Watch for incoming customer messages and trigger push notifications
  useChatNotificationWatcher(Boolean(token));

  // 3. Open the chat a notification tap asked for (app launched from killed
  //    state, or tap happened before the navigator was ready)
  const openPendingNotificationTarget = useCallback(async () => {
    if (!token || !navigationRef.isReady()) return;

    // Target queued by FCM / Notifee handlers
    flushPendingNav();

    // Notification that launched the app (killed state), handled once
    if (!launchNotificationHandledRef.current) {
      launchNotificationHandledRef.current = true;
      try {
        const initial = await notifee.getInitialNotification();
        openChatOrQueue(initial?.notification?.data);
      } catch (err) {
        console.debug("Notifee initial notification error:", err?.message);
      }
    }
  }, [token]);

  useEffect(() => {
    openPendingNotificationTarget();
  }, [openPendingNotificationTarget]);

  const baseTheme = theme.name === "dark" ? DarkTheme : DefaultTheme;
  const MyTheme = useMemo(
    () => ({
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: theme.background,
        card: theme.cardBackground,
        text: theme.text,
        border: theme.border,
        primary: theme.deliveryDate,
      },
    }),
    [theme, baseTheme],
  );

  if (isLoading) {
    return (
      <View
        style={[styles.loadingContainer, { backgroundColor: theme.background }]}
      >
        <ActivityIndicator size="large" color={theme.deliveryDate} />
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={MyTheme}
      onReady={openPendingNotificationTarget}
      onStateChange={flushPendingNav}
    >
      {token ? <RootStackNavigator /> : <AuthStack />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});