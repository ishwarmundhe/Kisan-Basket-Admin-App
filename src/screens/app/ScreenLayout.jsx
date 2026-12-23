import React from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../constant/ThemeContext";

// Stack headers and the tab bar already reserve the vertical safe areas.
const ScreenLayout = ({
  children,
  paddingHorizontal = 5,
  edges = ["left", "right"],
  style,
}) => {
  const { theme } = useTheme();
  return (
    <SafeAreaView
      edges={edges}
      style={[
        { flex: 1, backgroundColor: theme.background, paddingHorizontal },
        style,
      ]}
    >
      {children}
    </SafeAreaView>
  );
};

export default ScreenLayout;
