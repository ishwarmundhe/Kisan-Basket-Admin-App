import React from "react";
import { act, create } from "react-test-renderer";
import { useOrderConfirmationReturn } from "../src/hook/useOrderConfirmationReturn";

function Screen({ navigation, confirmed }) {
  useOrderConfirmationReturn(confirmed, navigation);
  return null;
}

let navigation;
let tree;
beforeEach(() => {
  jest.useFakeTimers();
  navigation = {
    isFocused: jest.fn(() => true),
    canGoBack: jest.fn(() => true),
    goBack: jest.fn(),
    replace: jest.fn(),
  };
  act(() => { tree = create(<Screen confirmed navigation={navigation} />); });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.useRealTimers();
});

test("returns once after the success animation", () => {
  jest.advanceTimersByTime(1999);
  expect(navigation.goBack).not.toHaveBeenCalled();
  jest.advanceTimersByTime(2001);
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
});

test("manual exit cancels the delayed action", () => {
  act(() => tree.unmount());
  jest.advanceTimersByTime(2000);
  expect(navigation.isFocused).not.toHaveBeenCalled();
});

test("leaves another focused screen alone", () => {
  navigation.isFocused.mockReturnValue(false);
  jest.advanceTimersByTime(2000);
  expect(navigation.goBack).not.toHaveBeenCalled();
  expect(navigation.replace).not.toHaveBeenCalled();
});

test("returns to the main tabs when there is no back history", () => {
  navigation.canGoBack.mockReturnValue(false);
  jest.advanceTimersByTime(2000);
  expect(navigation.goBack).not.toHaveBeenCalled();
  expect(navigation.replace).toHaveBeenCalledWith("MainTabs");
});
