import React from "react";
import { act, create } from "react-test-renderer";
import { Text, TouchableOpacity } from "react-native";
import { useQuery } from "@apollo/client/react";
import { ThemeContext, themes } from "../src/constant/ThemeContext";
import ChatList from "../src/screens/app/whatsappChat/WhatsAppChatListScreen";

jest.mock("../src/utils/localStore", () => ({ localStore: {} }));
jest.mock("sonner-native", () => ({ toast: {} }));
jest.mock("react-native-safe-area-context", () => ({ SafeAreaView: "SafeAreaView" }));
jest.mock("../src/hook/useChatPollInterval", () => ({ useChatPollInterval: () => 0 }));
jest.mock("@apollo/client/react", () => ({ useQuery: jest.fn(), useMutation: () => [jest.fn()] }));

test("permission denial hides cached rows and retry restores the authorized list", () => {
  const refetch = jest.fn();
  const data = { whatsAppConversations: [{ id: "1", customerName: "Test customer" }] };
  const render = () => (
    <ThemeContext.Provider value={{ theme: themes.light }}>
      <ChatList navigation={{ navigate: jest.fn() }} />
    </ThemeContext.Provider>
  );
  useQuery.mockReturnValue({ data, refetch, error: new Error("Required: MANAGE_WHATSAPP_CHAT, MANAGE_WHATSAPP_CAMPAIGN") });
  let tree;
  act(() => { tree = create(render()); });
  const labels = () => tree.root.findAllByType(Text).map(t => t.props.children).join(" ");
  expect(labels()).toContain("Ask your Saleor admin");
  expect(labels()).not.toContain("Test customer");
  const retry = tree.root.findAllByType(TouchableOpacity).find(b => b.props.children.props.children === "Retry");
  act(() => { retry.props.onPress(); });
  expect(refetch).toHaveBeenCalledTimes(1);
  useQuery.mockReturnValue({ data, refetch });
  act(() => { tree.update(render()); });
  expect(labels()).toContain("Test customer");
  act(() => tree.unmount());
});
