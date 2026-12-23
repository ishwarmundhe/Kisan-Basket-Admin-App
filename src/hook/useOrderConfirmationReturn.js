import { useEffect } from "react";

export function useOrderConfirmationReturn(confirmed, navigation) {
  useEffect(() => {
    if (!confirmed) return;

    const timer = setTimeout(() => {
      if (!navigation.isFocused()) return;
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.replace("MainTabs");
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [confirmed, navigation]);
}
