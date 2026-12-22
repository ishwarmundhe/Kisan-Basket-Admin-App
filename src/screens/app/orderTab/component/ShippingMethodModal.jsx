import React from "react";
import { Text, TouchableOpacity, ScrollView, View } from "react-native";
import { Modal } from "react-native-paper";
import { useTheme } from "../../../../constant/ThemeContext";
import { useStyle } from "./UseStyle";

export default function ShippingMethodModal({
  visible,
  onDismiss,
  shippingMethods,
  selectedShippingMethod,
  onSelect,
}) {
  const { theme } = useTheme();
  const styles = useStyle(theme);

  return (
    <Modal
      visible={visible}
      onDismiss={onDismiss}
      contentContainerStyle={styles.modalContainer}
    >
      <Text
        style={{
          fontSize: 18,
          fontWeight: "bold",
          marginBottom: 15,
          color: theme.text,
        }}
      >
        Select Shipping Method
      </Text>

      <ScrollView style={{ maxHeight: 250 }} showsVerticalScrollIndicator={false}>
        {shippingMethods.length > 0 ? (
          shippingMethods.map((method) => (
            <TouchableOpacity
              key={method.id}
              onPress={() => onSelect(method)}
              style={styles.slotItem}
            >
              <Text
                style={[
                  styles.slotText,
                  selectedShippingMethod?.id === method.id &&
                    styles.selectedSlotText,
                ]}
              >
                {method.name}
                {method.price?.amount != null ? ` - ₹${method.price.amount}` : ""}
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text
            style={{
              color: theme.secondary,
              paddingVertical: 20,
              textAlign: "center",
            }}
          >
            Select a customer address first to see shipping methods.
          </Text>
        )}
      </ScrollView>

      <View style={[styles.modalButtons, { marginTop: 15 }]}>
        <TouchableOpacity style={styles.modalButton} onPress={onDismiss}>
          <Text style={[styles.confirmButtonText, { color: theme.text }]}>
            Cancel
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}
