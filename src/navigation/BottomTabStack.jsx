import { screenLayout } from "../errorBoundry/ErrorBoundry";
import React from "react";
import { BottomTabBar, createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useTheme } from "../constant/ThemeContext";

// Screens
import TodayOrderScreen from "../screens/app/orderTab/Order";
import CustomerDetailScreen from "../screens/app/customerTab/CustomerScreen";
import AllOrdersScreen from "../screens/app/orderTab/AllOrdersScreen"; // Replaces ProductListScreen
import PendingPaymentScreen from "../screens/app/orderTab/PendingPaymentScreen";
import LedgerAdminScreen from "../screens/admin/LedgerAdminScreen";
import DeliveryMainScreen from "../screens/app/deliveryTab/Deliverymainscreen";

const Tab = createBottomTabNavigator();

const isIOS = Platform.OS === "ios";

const TabStateContext = React.createContext(null);
const bottomPadding = inset => (isIOS ? inset : Math.max(inset, 8));

const renderTabBar = props => (
  <TabStateContext.Provider value={props.state}>
    <BottomTabBar {...props} />
  </TabStateContext.Provider>
);

const LiquidHighlight = () => {
  const { index, routes } = React.useContext(TabStateContext);
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const side = Math.max(insets.left, insets.right);
  const slot = useSharedValue(0);
  const head = useSharedValue(index);
  const tail = useSharedValue(index);

  React.useEffect(() => {
    // The leading edge pulls ahead while the trailing edge catches up.
    head.value = withTiming(index, {
      duration: 360,
      easing: Easing.out(Easing.cubic),
    });
    tail.value = withTiming(index, {
      duration: 460,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [index, head, tail]);

  const motion = useAnimatedStyle(() => {
    const stretch = Math.abs(head.value - tail.value);
    return {
      start: Math.min(head.value, tail.value) * slot.value + 2,
      width: Math.max(0, (1 + stretch) * slot.value - 4),
      transform: [{ scaleY: 1 - Math.min(stretch, 1) * 0.28 }],
    };
  });

  return (
    <View
      pointerEvents="none"
      onLayout={({ nativeEvent }) => {
        slot.value = nativeEvent.layout.width / routes.length;
      }}
      style={{
        ...StyleSheet.absoluteFillObject,
        top: 4,
        bottom: bottomPadding(insets.bottom),
        left: side,
        right: side,
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            top: 0,
            bottom: 0,
            borderRadius: 16,
            backgroundColor: theme.accentSurface,
          },
          motion,
        ]}
      />
    </View>
  );
};

const renderHighlight = () => <LiquidHighlight />;

const renderTabLabel = ({ color, children, focused }) => (
  <Text
    numberOfLines={1}
    adjustsFontSizeToFit
    minimumFontScale={0.8}
    style={{
      color,
      fontSize: 12,
      fontWeight: focused ? "700" : "500",
      lineHeight: 15,
      height: 18,
      textAlign: "center",
    }}
  >
    {children}
  </Text>
);

const BottomTabs = () => {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  return (
    <Tab.Navigator screenLayout={screenLayout}
      tabBar={renderTabBar}
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: theme.primary },
        headerShadowVisible: false,
        headerTitleStyle: { color: theme.heading, fontSize: 19, fontWeight: "700" },
        headerTintColor: theme.text,
        tabBarStyle: {
          backgroundColor: theme.primary,
          height: 60 + bottomPadding(insets.bottom),
          paddingTop: 4,
          paddingBottom: bottomPadding(insets.bottom),
          borderTopColor: theme.border,
        },
        tabBarBackground: renderHighlight,
        tabBarLabelPosition: "below-icon",
        tabBarLabel: renderTabLabel,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.secondary,
        tabBarIcon: ({ focused, color }) => {
          let iconName;
          if (route.name === "Home") {
            iconName = focused ? "home" : "home-outline";
          } else if (route.name === "Customer") {
            iconName = focused ? "people" : "people-outline";
          } else if (route.name === "AllOrders") {
            // Updated icon for All Orders
            iconName = focused ? "list" : "list-outline";
          } else if (route.name === "PendingPayment") {
            iconName = focused ? "cash" : "cash-outline";
          } else if (route.name === "Ledger") {
            iconName = focused ? "wallet" : "wallet-outline";
          } else if (route.name === "Delivery") {
            iconName = focused ? "bicycle" : "bicycle-outline";
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={TodayOrderScreen}
        options={({ navigation }) => ({
          title: "Today",
          headerRight: () => (
            <TouchableOpacity
              onPress={() => navigation.navigate("Settings")}
              style={{ marginRight: 16 }}
            >
              <Ionicons name="settings-outline" size={26} color={theme.accent} />
            </TouchableOpacity>
          ),
        })}
      />

      <Tab.Screen
        name="AllOrders"
        component={AllOrdersScreen}
        options={{ title: "All Orders", tabBarLabel: ({ color, focused }) => renderTabLabel({ color, focused, children: "Orders" }) }}
      />

      <Tab.Screen
        name="PendingPayment"
        component={PendingPaymentScreen}
        options={{ title: "Pending Payment", tabBarLabel: ({ color, focused }) => renderTabLabel({ color, focused, children: "Payments" }) }}
      />

      <Tab.Screen
        name="Ledger"
        component={LedgerAdminScreen}
        options={{
          title: "Expense",
          headerShown: true,
        }}
      />
      <Tab.Screen name="Delivery" component={DeliveryMainScreen} />
    </Tab.Navigator>
  );
};

export default BottomTabs;
