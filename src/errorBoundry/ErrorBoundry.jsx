import React, { useContext } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
} from "react-native";
import { ThemeContext, themes } from "../constant/ThemeContext";

function RecoveryView({ navigation, onRetry }) {
  // The root boundary must also work before ThemeProvider mounts.
  const system = useColorScheme();
  const theme =
    useContext(ThemeContext)?.theme ?? themes[system] ?? themes.light;
  const canReturn = navigation?.canGoBack();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: theme.heading }]}
      >
        {navigation ? "This screen couldn’t load" : "Something went wrong"}
      </Text>
      <Text style={[styles.message, { color: theme.secondary }]}>
        {navigation
          ? "Try loading this screen again. Unsaved changes may be lost."
          : "Try restarting the app view. If this keeps happening, close and reopen the app."}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={[styles.button, { backgroundColor: theme.accent }]}
      >
        <Text style={[styles.label, { color: theme.onAccent }]}>Try again</Text>
      </Pressable>
      {canReturn && (
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => {
            if (navigation.isFocused() && navigation.canGoBack())
              navigation.goBack();
          }}
        >
          <Text style={[styles.label, { color: theme.accent }]}>Go back</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    if (__DEV__) {
      console.warn(
        "[Render failure]",
        this.props.scope,
        error?.name,
        info.componentStack,
      );
    }
  }

  retry = () => this.setState({ failed: false });

  render() {
    return this.state.failed ? (
      <RecoveryView navigation={this.props.navigation} onRetry={this.retry} />
    ) : (
      this.props.children
    );
  }
}

export function screenLayout({ children, navigation, route }) {
  return (
    <ErrorBoundary key={route.key} scope={route.name} navigation={navigation}>
      {children}
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  title: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  message: {
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    marginVertical: 18,
    maxWidth: 360,
  },
  button: {
    minHeight: 48,
    minWidth: 160,
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 16, fontWeight: "700" },
});

export default ErrorBoundary;
