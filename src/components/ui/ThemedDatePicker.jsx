import React from "react";
import { Platform } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { themes, useTheme } from "../../constant/ThemeContext";

export default function ThemedDatePicker(props) {
  const { theme } = useTheme();

  if (Platform.OS === "android") {
    // AppTheme uses a light native dialog even when the JS theme is dark.
    return (
      <DateTimePicker
        {...props}
        positiveButton={{ textColor: themes.light.accent }}
        negativeButton={{ textColor: themes.light.text }}
      />
    );
  }

  return (
    <DateTimePicker
      {...props}
      themeVariant={theme.name}
      accentColor={theme.accent}
      textColor={props.display === "spinner" ? theme.text : undefined}
      style={[{ backgroundColor: theme.primary }, props.style]}
    />
  );
}
