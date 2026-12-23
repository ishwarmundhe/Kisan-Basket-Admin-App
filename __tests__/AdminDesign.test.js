import React from "react";
import { act, create } from "react-test-renderer";
import { TouchableOpacity, Text } from "react-native";
import { ThemeContext, themes } from "../src/constant/ThemeContext";
import OrderFacts from "../src/screens/app/orderTab/component/OrderFacts";
import DashboardStats from "../src/screens/app/productsTab/DashboardStats";
import ThemeSettings from "../src/screens/theme/ThemeSetting";
import Delivery from "../src/screens/app/deliveryTab/Deliverymainscreen";
import Ledger from "../src/screens/admin/LedgerAdminScreen";

import ProductsSheet from "../src/components/custom/bottomSheetProductList";
import MessageBubble from "../src/screens/app/whatsappChat/components/MessageBubble";
import { StyleSheet } from "react-native";

jest.mock("sonner-native", () => ({ toast: {} }));
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: "SafeAreaView",
}));
jest.mock("../src/graphql/Query", () => ({}));
jest.mock("../src/graphql/Mutation", () => ({}));
jest.mock("@apollo/client/react", () => ({
  useLazyQuery: () => [jest.fn(), {}],
  useMutation: () => [jest.fn(), {}],
}));

jest.mock("../src/utils/localStore", () => ({}));
jest.mock("react-native-vector-icons/Ionicons", () => "Icon");
jest.mock("react-native-vector-icons/MaterialCommunityIcons", () => "Icon");
jest.mock("../src/screens/app/deliveryTab/tabs/Orderstab", () => "Orders");
jest.mock("../src/screens/app/deliveryTab/tabs/Riderstab", () => "Riders");
jest.mock("../src/screens/app/deliveryTab/tabs/Codtab", () => "COD");
jest.mock("../src/screens/admin/components/EntriesManagement", () => "Entries");
jest.mock("../src/screens/admin/components/SummaryManagement", () => "Summary");
jest.mock(
  "../src/screens/admin/components/CategoriesManagement",
  () => "Categories",
);
jest.mock(
  "../src/screens/admin/components/EntryTypesManagement",
  () => "Types",
);

let root;
afterEach(() => {
  act(() => root?.unmount());
  root = null;
});
function luminance(hex) {
  return hex
    .slice(1)
    .match(/../g)
    .reduce((sum, value, i) => {
      const c = parseInt(value, 16) / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][i] *
          (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
}
describe.each(Object.values(themes))("$name design", (theme) => {
  const render = (element, extra = {}) => {
    act(() => {
      root = create(
        <ThemeContext.Provider
          value={{ theme, currentTheme: theme.name, ...extra }}
        >
          {element}
        </ThemeContext.Provider>,
      );
    });
    return root.root;
  };
  const press = (tree, i) =>
    act(() => {
      tree.findAllByType(TouchableOpacity)[i].props.onPress();
    });
  test("paired colors meet 4.5 to 1 contrast", () => {
    for (const [fg, bg] of [
      ["text", "primary"],
      ["secondary", "background"],
      ["secondary", "primary"],
      ["accent", "accentSurface"],
      ["error", "dangerSurface"],
      ["warning", "warningSurface"],
      ["onAccent", "accent"],
    ]) {
      const a = luminance(theme[fg]),
        b = luminance(theme[bg]);
      expect(
        (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
  test("order card displays real order fields, including zero", () => {
    const tree = render(
      <OrderFacts
        order={{
          number: "987",
          status: "PARTIALLY_FULFILLED",
          total: { gross: { currency: "INR", amount: 0 } },
        }}
        address="Lane 4"
        name="Test customer"
        items="Rice"
      />,
    );
    const values = tree
      .findAllByType(Text)
      .map((el) => el.props.children)
      .flat()
      .join("");
    for (const label of [
      "#987",
      "partially fulfilled",
      "₹0",
      "Lane 4",
      "Test customer",
      "Rice",
    ])
      expect(values).toContain(label);
  });
  test("dashboard keeps navigation and vegetable filter callbacks", () => {
    const onPress = jest.fn(),
      onFilterSelect = jest.fn();
    const tree = render(
      <DashboardStats
        todaysOrderCount={17}
        onPress={onPress}
        onFilterSelect={onFilterSelect}
      />,
    );
    press(tree, 1);
    press(tree, 2);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onFilterSelect).toHaveBeenCalledWith("Vegetable");
  });
  test("appearance changes use the existing preference keys", () => {
    const toggleTheme = jest.fn();
    const tree = render(<ThemeSettings />, { toggleTheme, themeMode: "auto" });
    for (let i = 0; i < 3; i++) press(tree, i);
    expect(toggleTheme.mock.calls.flat()).toEqual(["light", "dark", "auto"]);
  });
  test("delivery switches between existing tabs", () => {
    const tree = render(<Delivery />);
    for (const [i, key] of ["Orders", "Riders", "COD"].entries()) {
      press(tree, i);
      expect(tree.findAllByType(key)).toHaveLength(1);
    }
  });
  test("product sheet only displays available variants with themed labels", () => {
    const variants = [0, 2].map((quantityAvailable) => ({
      id: String(quantityAvailable),
      name: quantityAvailable ? "1 kg" : "Unavailable",
      quantityAvailable,
      pricing: { price: { gross: { amount: 120 } } },
    }));
    const tree = render(
      <ProductsSheet onSearchChange={jest.fn()} list={[{ node: { id: "1", name: "Atta", variants } }]} />,
    );
    const texts = tree.findAllByType(Text);
    expect(texts.some((el) => el.props.children === "Unavailable")).toBe(false);
    const label = texts.find((el) => el.props.children === "1 kg");
    expect(StyleSheet.flatten(label.props.style).color).toBe(theme.text);
  });
  test("chat message uses the current text color", () => {
    const tree = render(
      <MessageBubble
        message={{
          messageType: "text",
          direction: "INBOUND",
          content: "Hello",
          createdAt: "2026-01-01T10:00:00Z",
        }}
      />,
    );
    const body = tree
      .findAllByType(Text)
      .find((el) => el.props.children === "Hello");
    expect(StyleSheet.flatten(body.props.style).color).toBe(theme.text);
  });
  test("ledger keeps its two enabled tabs", () => {
    const tree = render(<Ledger />);
    expect(tree.findAllByType(TouchableOpacity)).toHaveLength(2);
    expect(tree.findAllByType("Summary")).toHaveLength(1);
    press(tree, 1);
    expect(tree.findAllByType("Entries")).toHaveLength(1);
  });
});
