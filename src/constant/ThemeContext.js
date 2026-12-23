import { useColorScheme } from "react-native";
import React, { createContext, useState, useContext, useEffect } from "react";
import { localStore } from "../utils/localStore";

export const ThemeContext = createContext();

// Shared surfaces and paired foregrounds for the admin screens.
export const themes = {
  dark: {
    name: "dark",
    background: "#101A17",
    primary: "#1C2A25",
    cardBackground: "#1C2A25",
    heading: "#F5FAF7",
    text: "#F2F7F4",
    secondary: "#B6C9C1",
    border: "#364B42",
    textSecondary: "#A6EFBD",
    shareButtonColor: "#164633",
    deliveryDate: "#98EBBC",
    success: "#98EBBC",
    logOutBackground: "#FDA4A4",
    error: "#FDA4A4",
    info: "#AECBFF",
    warning: "#FFD085",
    warningSurface: "#503A20",
    dangerSurface: "#49272B",
    accentSurface: "#164633",
    accent: "#A6EFBD",
    onAccent: "#113326",
  },
  light: {
    name: "light",
    background: "#F6F8F5",
    primary: "#FFFFFF",
    cardBackground: "#FFFFFF",
    heading: "#102D23",
    text: "#162E26",
    secondary: "#52685F",
    border: "#DCE6DF",
    textSecondary: "#096447",
    shareButtonColor: "#E1F3E7",
    deliveryDate: "#096447",
    success: "#096447",
    logOutBackground: "#A63333",
    error: "#A63333",
    info: "#1E4D99",
    warning: "#854400",
    warningSurface: "#FFF0D6",
    dangerSurface: "#FDE8E8",
    accentSurface: "#E1F3E7",
    accent: "#096447",
    onAccent: "#FFFFFF",
  },
};

const validMode = mode => ["auto", "light", "dark"].includes(mode);

export const ThemeProvider = ({ children }) => {
  const systemTheme = useColorScheme();
  const [themeMode, setThemeMode] = useState(null);

  useEffect(() => {
    localStore.getCurrentTheme().then(
      saved => setThemeMode(validMode(saved) ? saved : "auto"),
      () => setThemeMode("auto"),
    );
  }, []);

  const toggleTheme = mode => {
    if (!validMode(mode)) return;
    setThemeMode(mode);
    localStore.setTheme(mode);
  };

  if (!themeMode) return null;

  // Keep the preference separate from the palette used by screens.
  const currentTheme = themeMode === "auto" ? (systemTheme ?? "light") : themeMode;

  return (
    <ThemeContext.Provider
      value={{ theme: themes[currentTheme], currentTheme, themeMode, toggleTheme, themes }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
