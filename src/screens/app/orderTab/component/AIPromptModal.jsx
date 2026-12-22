import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Modal } from "react-native-paper";
import { useTheme } from "../../../../constant/ThemeContext";
import { useStyle } from "./UseStyle";

export default function AIPromptModal({
  visible,
  aiLoading,
  isBusy,
  promptInputRef,
  promptTextRef,
  onClose,
  onSubmit,
}) {
  const { theme } = useTheme();
  const styles = useStyle(theme);

  return (
    <Modal
      visible={visible}
      dismissable={!aiLoading}
      onDismiss={() => {
        if (!aiLoading) onClose();
      }}
      contentContainerStyle={[styles.modalContainer, { maxHeight: "90%" }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flexShrink: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 10 }}
        >
          <Text
            style={{
              fontSize: 18,
              fontWeight: "bold",
              marginBottom: 15,
              color: theme.text,
            }}
          >
            AI Order Prompt
          </Text>

          {isBusy ? (
            <View
              style={{
                paddingVertical: 40,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ActivityIndicator
                size="large"
                color={theme.deliveryDate || "#4ade80"}
              />
              <Text
                style={{
                  marginTop: 15,
                  fontSize: 15,
                  color: theme.text,
                  textAlign: "center",
                }}
              >
                Processing AI Prompt...{"\n"}Mapping products & assigning
                customer.
              </Text>
            </View>
          ) : (
            <>
              <TextInput
                ref={promptInputRef}
                style={{
                  borderWidth: 1,
                  borderColor: theme.secondary,
                  borderRadius: 8,
                  padding: 12,
                  color: theme.text,
                  minHeight: 120,
                  maxHeight: 220,
                  textAlignVertical: "top",
                  marginBottom: 20,
                  backgroundColor: theme.background,
                }}
                multiline
                scrollEnabled={true}
                placeholder="e.g., Bhendi - 500 gm&#10;Tomato - 1.5 kg..."
                placeholderTextColor={theme.secondary}
                defaultValue={promptTextRef.current}
                onChangeText={(text) => {
                  promptTextRef.current = text;
                }}
                editable={!aiLoading}
                autoCorrect={false}
                spellCheck={false}
                autoCapitalize="none"
              />

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "flex-end",
                  gap: 20,
                }}
              >
                <TouchableOpacity onPress={onClose} disabled={aiLoading}>
                  <Text
                    style={{
                      color: theme.secondary,
                      fontWeight: "600",
                      fontSize: 16,
                    }}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={onSubmit} disabled={aiLoading}>
                  <Text
                    style={{
                      color: theme.textSecondary || "#4ade80",
                      fontWeight: "600",
                      fontSize: 16,
                    }}
                  >
                    Submit
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
