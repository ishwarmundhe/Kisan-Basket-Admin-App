import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useTheme } from "../../constant/ThemeContext";

const options = [
  { value: "light", label: "Light", icon: "sunny-outline" },
  { value: "dark", label: "Dark", icon: "moon-outline" },
  { value: "auto", label: "Auto", icon: "phone-portrait-outline" },
];

export default function ThemeSettings() {
  const { theme, themeMode, currentTheme, toggleTheme } = useTheme();
  const dark = currentTheme === "dark";
  const accent = dark ? "#86EFAC" : "#166534";

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: theme.text }]}>Appearance</Text>
      <View style={[styles.row, { borderColor: theme.border, backgroundColor: theme.primary }]}>
        {options.map(({ value, label, icon }) => {
          const selected = themeMode === value;
          const color = selected ? accent : theme.secondary;
          return (
            <TouchableOpacity
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={label}
              accessibilityState={{ checked: selected }}
              onPress={() => toggleTheme(value)}
              style={[
                styles.option,
                selected && { backgroundColor: dark ? "#123D30" : "#DCFCE7" },
              ]}
            >
              <Ionicons name={icon} size={21} color={color} />
              <Text style={{ color, fontWeight: selected ? "700" : "500" }}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={[styles.hint, { color: theme.secondary }]}>
        {themeMode === "auto"
          ? `Following your phone’s appearance (${dark ? "Dark" : "Light"})`
          : "Choose Auto to follow your phone’s appearance."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginHorizontal: 16, marginBottom: 22 },
  title: { fontSize: 18, fontWeight: "600", marginBottom: 10 },
  row: { flexDirection: "row", borderWidth: 1, borderRadius: 16, padding: 4 },
  option: { flex: 1, alignItems: "center", paddingVertical: 12, gap: 6, borderRadius: 12 },
  hint: { fontSize: 13, marginTop: 8 },
});
