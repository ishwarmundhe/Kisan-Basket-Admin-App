import React from "react";
import { Text, TouchableOpacity, ScrollView, View } from "react-native";
import { Modal } from "react-native-paper";
import { useTheme } from "../../../../constant/ThemeContext";
import { useStyle } from "./UseStyle";

export default function UnmatchedItemsModal({ visible, onDismiss, itemsText }) {
  const { theme } = useTheme();
  const styles = useStyle(theme);

  return (
    <Modal
      visible={visible}
      onDismiss={onDismiss}
      contentContainerStyle={[styles.modalContainer, { maxHeight: "80%" }]}
    >
      <Text className="text-orange-500 font-bold text-xl ">
        Warning: Items Not Found
      </Text>

      <Text style={{ fontSize: 15, marginBottom: 15, color: theme.text }}>
        The AI could not find or process the following items in your catalog.
        Please add them manually if needed:
      </Text>

      <ScrollView
        style={{ maxHeight: 200, marginBottom: 20, paddingHorizontal: 5 }}
        showsVerticalScrollIndicator={true}
      >
        <Text style={{ fontSize: 15, color: theme.secondary, lineHeight: 24 }}>
          {itemsText}
        </Text>
      </ScrollView>

      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <TouchableOpacity
          style={{ paddingHorizontal: 15, paddingVertical: 5 }}
          onPress={onDismiss}
        >
          <Text
            style={{
              color: theme.textSecondary || "#4ade80",
              fontWeight: "bold",
              fontSize: 16,
            }}
          >
            OK
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}
