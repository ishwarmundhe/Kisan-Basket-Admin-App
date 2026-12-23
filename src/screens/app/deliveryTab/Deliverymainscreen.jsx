import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import OrdersTab from "./tabs/Orderstab";
import RidersTab from "./tabs/Riderstab";
import CODTab from "./tabs/Codtab";
import { useTheme } from "../../../constant/ThemeContext";

const TABS = [
  { key: "orders", label: "Orders" },
  { key: "riders", label: "Riders" },
  { key: "cod", label: "COD" },
];

const DeliveryMainScreen = () => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState("orders");

  return (
    <View
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >

      <View style={[styles.tabBar, { backgroundColor: theme.primary, borderColor: theme.border }]}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                active && { backgroundColor: theme.accentSurface },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text
                style={{
                  color: active ? theme.accent : theme.secondary,
                  fontWeight: "600",
                }}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ flex: 1 }}>
        {activeTab === "orders" && <OrdersTab />}
        {activeTab === "riders" && <RidersTab />}
        {activeTab === "cod" && <CODTab />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    borderWidth: 1, borderRadius: 16, marginHorizontal: 14, marginVertical: 10, padding: 4,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
  },
});

export default DeliveryMainScreen;
