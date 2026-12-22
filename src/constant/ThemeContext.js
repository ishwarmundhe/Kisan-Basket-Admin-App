import { useColorScheme } from "react-native";
import React, { createContext, useState, useContext, useEffect } from "react";
import { localStore } from "../utils/localStore";

export const ThemeContext = createContext();

// Shadcn-like Color Palette (Zinc Variant)
export const themes = {
  dark: {
    name: "dark",
    // Base Layout
    background: "#09090b", // Zinc 950 (Deep Black/Background)
    primary: "#18181b", // Zinc 900 (Card Background/Surface)

    // Text & Content
    text: "#fafafa", // Zinc 50 (Main Text)
    heading: "#ffffff", // Pure White
    secondary: "#a1a1aa", // Zinc 400 (Muted Text)

    // Actions & Borders
    border: "#27272a", // Zinc 800 (Subtle Borders)
    textSecondary: "#fafafa", // Zinc 50 (Primary Button Background - Inverted)
    shareButtonColor: "#27272a", // Zinc 800 (Secondary Button)

    // Status / Functional
    deliveryDate: "#4ade80", // Green-400 (Success/Info)
    logOutBackground: "#ef4444", // Red-500 (Destructive)
    error: "#ef4444",
    success: "#22c55e",

    // Fallbacks/Extras
    cardBackground: "#18181b",
  },
  light: {
    name: "light",
    // Base Layout
    background: "#ffffff", // Pure White
    primary: "#ffffff", // White (Card Background)

    // Text & Content
    text: "#09090b", // Zinc 950 (Main Text)
    heading: "#09090b", // Zinc 900
    secondary: "#09090b", // Zinc 500 (Muted Text)

    // Actions & Borders
    border: "#e4e4e7", // Zinc 200 (Borders)
    textSecondary: "#18181b", // Zinc 900 (Primary Button Background)
    shareButtonColor: "#f4f4f5", // Zinc 100 (Secondary Button)

    // Status / Functional
    deliveryDate: "#16a34a", // Green-600
    logOutBackground: "#dc2626", // Red-600
    error: "#dc2626",
    success: "#16a34a",

    // Fallbacks/Extras
    cardBackground: "#ffffff",
  },
};

const validMode = mode => ["auto", "light", "dark"].includes(mode);

export const ThemeProvider = ({ children }) => {
  const systemTheme = useColorScheme();
  const [themeMode, setThemeMode] = useState(null);

  useEffect(() => {
    localStore.getCurrentTheme().then(saved => {
      setThemeMode(validMode(saved) ? saved : "auto");
    });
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
