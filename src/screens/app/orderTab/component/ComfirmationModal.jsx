import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Modal } from "react-native-paper";
import { useTheme } from "../../../../constant/ThemeContext";
import { useStyle } from "./UseStyle";

// Reusable Yes/No dialog (cancel order, confirm order)
export default function ConfirmationModal({
  visible,
  onDismiss,
  message,
  cancelLabel = "No",
  confirmLabel,
  confirmColor,
  onConfirm,
}) {
  const { theme } = useTheme();
  const styles = useStyle(theme);

  return (
    <Modal
      visible={visible}
      onDismiss={onDismiss}
      contentContainerStyle={styles.modalContainer}
    >
      <Text style={{ fontSize: 16, marginBottom: 20, color: theme.text }}>
        {message}
      </Text>
      <View
        style={{ flexDirection: "row", justifyContent: "flex-end", gap: 20 }}
      >
        <TouchableOpacity onPress={onDismiss}>
          <Text
            style={{ color: theme.secondary, fontWeight: "600", fontSize: 16 }}
          >
            {cancelLabel}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onConfirm}>
          <Text style={{ color: confirmColor, fontWeight: "600", fontSize: 16 }}>
            {confirmLabel}
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}
