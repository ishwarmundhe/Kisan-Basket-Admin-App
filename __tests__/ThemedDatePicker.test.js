import React from "react";
import { act, create } from "react-test-renderer";
import { Platform, StyleSheet } from "react-native";
import { ThemeContext, themes } from "../src/constant/ThemeContext";
import ThemedDatePicker from "../src/components/ui/ThemedDatePicker";

jest.mock("../src/utils/localStore", () => ({ localStore: {} }));
jest.mock("@react-native-community/datetimepicker", () => "NativeDatePicker");

const originalOS = Platform.OS;
let tree;
afterEach(() => {
  Platform.OS = originalOS;
  act(() => tree?.unmount());
});

function renderPicker(theme, display) {
  const props = { display, value: new Date(), maximumDate: new Date(), onChange: jest.fn() };
  act(() => {
    tree = create(
      <ThemeContext.Provider value={{ theme }}>
        <ThemedDatePicker {...props} />
      </ThemeContext.Provider>
    );
  });
  const native = tree.root.findByType("NativeDatePicker").props;
  expect(native).toMatchObject(props);
  return native;
}

test.each(["light", "dark"])("iOS uses resolved %s colors", name => {
  Platform.OS = "ios";
  const theme = themes[name];
  const picker = renderPicker(theme, "spinner");
  expect(picker.themeVariant).toBe(name);
  expect(picker.textColor).toBe(theme.text);
  expect(picker.accentColor).toBe(theme.accent);
  expect(StyleSheet.flatten(picker.style).backgroundColor).toBe(theme.primary);
});

test("Android keeps readable actions on the light native dialog", () => {
  Platform.OS = "android";
  const picker = renderPicker(themes.dark, "default");
  expect(picker.positiveButton.textColor).toBe(themes.light.accent);
  expect(picker.negativeButton.textColor).toBe(themes.light.text);
});
