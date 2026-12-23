import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useTheme } from "../../../../constant/ThemeContext";

export default function OrderFacts({ order, address, name, items, lines = 2 }) {
  const { theme } = useTheme();
  const gross = order?.total?.gross;
  const status = order?.status;
  const cancelled = status === "CANCELED";
  const done = status === "FULFILLED";
  const tint = cancelled ? theme.error : done ? theme.success : theme.warning;
  const surface = cancelled
    ? theme.dangerSurface
    : done
      ? theme.accentSurface
      : theme.warningSurface;
  const label = status?.toLowerCase().replace(/_/g, " ");
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {!!order?.number && (
          <Text style={[styles.number, { color: theme.secondary }]}>
            #{order.number}
          </Text>
        )}
        {!!label && (
          <View style={[styles.badge, { backgroundColor: surface }]}>
            <Text style={[styles.status, { color: tint }]}>{label}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.title, { color: theme.heading }]}>
        {address || "No address provided"}
      </Text>
      <Text style={[styles.name, { color: theme.text }]}>
        {name || "No customer name"}
      </Text>
      {!!items && (
        <Text
          numberOfLines={lines}
          style={[styles.detail, { color: theme.secondary }]}
        >
          {items}
        </Text>
      )}
      <View style={[styles.row, styles.bottom]}>
        <Ionicons name="calendar-outline" color={theme.accent} size={15} />
        <Text style={[styles.date, { color: theme.accent }]}>
          Delivery {order?.deliveryDate ?? "—"}
        </Text>
        <Text style={[styles.amount, { color: theme.heading }]}>
          {gross?.currency === "INR"
            ? "₹"
            : gross?.currency
              ? gross.currency + " "
              : ""}
          {gross?.amount ?? "—"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 5 },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 7 },
  number: { fontSize: 12, fontWeight: "600" },
  badge: { borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 },
  status: { fontWeight: "700", fontSize: 11, textTransform: "capitalize" },
  title: { fontSize: 16, fontWeight: "700", lineHeight: 22, marginTop: 3 },
  name: { fontSize: 14, fontWeight: "500" },
  detail: { fontSize: 13, lineHeight: 19 },
  bottom: { marginTop: 6 },
  date: { fontSize: 12, fontWeight: "600", flexGrow: 1 },
  amount: { fontSize: 18, fontWeight: "700", fontVariant: ["tabular-nums"] },
});
