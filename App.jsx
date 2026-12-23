import React from "react";
import "react-native-gesture-handler";
import "react-native-reanimated";
import { enableScreens } from "react-native-screens";
import "./global.css";

enableScreens();

import { SafeAreaProvider } from "react-native-safe-area-context";
import { View, Platform, StatusBar, StyleSheet } from "react-native";
import { client } from "./src/client/client";
import { AuthProvider } from "./src/constant/AuthProvider";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Navigation from "./src/navigation/Navigation";
import { ThemeProvider, useTheme } from "./src/constant/ThemeContext";
import { KeyboardProvider } from "react-native-keyboard-controller";
import ErrorBoundary from "./src/errorBoundry/ErrorBoundry";
import { ApolloProvider } from "@apollo/client/react";
import { Provider } from "react-redux";
import { store } from "./src/redux/store";
import { Toaster } from "sonner-native";
import { useTokenManager } from "./src/hook/useTokenManager";
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from "react-native-paper";

const AppInitializer = ({ children }) => {
  useTokenManager();
  return <>{children}</>;
};

const ThemedUI = ({ children }) => {
  const { currentTheme } = useTheme();
  const dark = currentTheme === "dark";
  return (
    <PaperProvider theme={dark ? MD3DarkTheme : MD3LightTheme}>
      <StatusBar
        animated
        barStyle={dark ? "light-content" : "dark-content"}
        translucent={Platform.OS === "android"}
        backgroundColor="transparent"
      />
      {children}
      <Toaster theme={currentTheme} />
    </PaperProvider>
  );
};

const AppProviders = () => {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <View style={styles.root}>
          <ApolloProvider client={client}>
            <Provider store={store}>
              <ThemeProvider>
                <ThemedUI>
                  <AuthProvider>
                    <KeyboardProvider>
                      <ErrorBoundary scope="Navigation">
                        <AppInitializer>
                          <Navigation />
                        </AppInitializer>
                      </ErrorBoundary>
                    </KeyboardProvider>
                  </AuthProvider>
                </ThemedUI>
              </ThemeProvider>
            </Provider>
          </ApolloProvider>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const App = () => (
  <ErrorBoundary scope="App">
    <AppProviders />
  </ErrorBoundary>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  root: { flex: 1 },
});

export default App;
