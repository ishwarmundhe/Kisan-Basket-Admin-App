import React from "react";
import { Text } from "react-native";
import { act, create } from "react-test-renderer";
import ErrorBoundary, { screenLayout } from "../src/errorBoundry/ErrorBoundry";
import { ThemeProvider } from "../src/constant/ThemeContext";
import { localStore } from "../src/utils/localStore";

jest.mock("../src/utils/localStore", () => ({
  localStore: { getCurrentTheme: jest.fn() },
}));

let tree;
let fail;
function Broken() {
  if (fail) throw new Error("private detail");
  return <Text>Recovered</Text>;
}
const labels = () => tree.root.findAllByType(Text).map((t) => t.props.children);
const press = (label) =>
  act(() => {
    tree.root
      .findAll(
        (p) =>
          p.props.accessibilityRole === "button" &&
          typeof p.props.onPress === "function",
      )
      .find((p) => p.props.children.props.children === label)
      .props.onPress();
  });

beforeEach(() => {
  fail = true;
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  act(() => tree?.unmount());
  jest.restoreAllMocks();
});

test("root fallback works without providers and supports repeated manual retries", () => {
  act(() => {
    tree = create(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
  });
  expect(labels()).toContain("Try again");
  expect(labels()).not.toContain("Go back");
  expect(JSON.stringify(tree.toJSON())).not.toContain("private detail");
  press("Try again");
  expect(labels()).toContain("Try again");
  fail = false;
  press("Try again");
  expect(labels()).toEqual(["Recovered"]);
});

test("a failed route leaves sibling screens mounted and guards stale back actions", () => {
  const navigation = {
    isFocused: jest.fn(() => true),
    canGoBack: jest.fn(() => true),
    goBack: jest.fn(),
  };
  const route = { key: "order-1", name: "createOrder" };
  act(() => {
    tree = create(
      <ErrorBoundary>
        <Text>Other tab</Text>
        {screenLayout({ route, navigation, children: <Broken /> })}
      </ErrorBoundary>,
    );
  });
  expect(labels()).toContain("Other tab");
  navigation.isFocused.mockReturnValueOnce(false);
  press("Go back");
  expect(navigation.goBack).not.toHaveBeenCalled();
  press("Go back");
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
  fail = false;
  press("Try again");
  expect(labels()).toEqual(["Other tab", "Recovered"]);
});

test("rejected theme storage does not leave startup blank", async () => {
  localStore.getCurrentTheme.mockRejectedValueOnce(
    new Error("storage unavailable"),
  );
  await act(async () => {
    tree = create(
      <ThemeProvider>
        <Text>Ready</Text>
      </ThemeProvider>,
    );
  });
  expect(labels()).toContain("Ready");
});
