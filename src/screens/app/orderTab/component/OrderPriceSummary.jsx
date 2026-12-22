import React from "react";
import { View, Text } from "react-native";
import { useTheme } from "../../../../constant/ThemeContext";

const Row = ({ label, value, color, bold }) => (
  <View
    style={{
      flexDirection: "row",
      justifyContent: "space-between",
      paddingVertical: 4,
    }}
  >
    <Text style={{ color: bold ? color.text : color.secondary, fontWeight: bold ? "bold" : "normal" }}>
      {label}
    </Text>
    <Text style={{ color: color.text, fontWeight: bold ? "bold" : "normal" }}>
      {value}
    </Text>
  </View>
);

export default function OrderPriceSummary({
  itemsSubtotal,
  selectedShippingMethod,
  shippingSummary,
  isApplyingShipping,
}) {
  const { theme } = useTheme();

  let deliveryValue = "Select address";
  if (isApplyingShipping) {
    deliveryValue = "...";
  } else if (shippingSummary) {
    deliveryValue =
      shippingSummary.shippingAmount > 0
        ? `₹${Number(shippingSummary.shippingAmount).toFixed(2)}`
        : "Free";
  }

  const showTotal = shippingSummary?.totalAmount != null && !isApplyingShipping;

  return (
    <View
      style={{
        marginHorizontal: 16,
        marginBottom: 12,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: theme.secondary,
      }}
    >
      <Row
        label="Items total"
        value={`₹${itemsSubtotal.toFixed(2)}`}
        color={theme}
      />
      <Row
        label={`Delivery charge${
          selectedShippingMethod?.name ? ` (${selectedShippingMethod.name})` : ""
        }`}
        value={deliveryValue}
        color={theme}
      />
      {showTotal && (
        <View
          style={{
            paddingTop: 8,
            marginTop: 4,
            borderTopWidth: 1,
            borderTopColor: theme.secondary,
          }}
        >
          <Row
            label="Total"
            value={`₹${Number(shippingSummary.totalAmount).toFixed(2)}`}
            color={theme}
            bold
          />
        </View>
      )}
    </View>
  );
}
