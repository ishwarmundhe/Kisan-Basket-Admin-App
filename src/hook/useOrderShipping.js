import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useApolloClient } from "@apollo/client/react";
import { GET_SHIPPING_METHODS } from "../graphql/Query";
import { SHIPPING_METHOD_UPDATE } from "../graphql/Mutation";

const configurationError =
  "No delivery methods returned. Check the shipping zone country, channel, warehouse and stock.";

const isStaff = (method) =>
  /staff/i.test(method.name) ||
  method.metadata?.some(
    ({ key, value }) => key === "visibility" && value === "staff",
  );

export function selectShipping(order, manualId) {
  const subtotal = order?.subtotal?.gross?.amount;
  const methods = order?.shippingMethods;
  if (__DEV__) {
    console.log("[Draft shipping]", {
      subtotal,
      shippingAddress: order?.shippingAddress,
      shippingMethods: methods,
    });
  }
  if (!order) throw new Error("Could not load order delivery details.");
  if (!order.shippingAddress) return { methods: [], message: "Select address" };
  if (!Number.isFinite(subtotal)) throw new Error("Missing order subtotal.");
  if (!methods?.length) throw new Error(configurationError);

  const eligible = methods
    .filter((method) => {
      const min = method.minimumOrderPrice?.amount;
      const max = method.maximumOrderPrice?.amount;
      const price = method.price?.amount;
      return (
        method.id &&
        method.active === true &&
        Number.isFinite(price) &&
        price >= 0 &&
        (min == null || subtotal >= min) &&
        (max == null || subtotal <= max)
      );
    })
    .sort((a, b) => a.price.amount - b.price.amount);

  const manual = eligible.find((method) => method.id === manualId);
  const method = manual ?? eligible.find((item) => !isStaff(item));
  return {
    methods: eligible,
    subtotal,
    method,
    manualId: manual?.id,
    message: method
      ? null
      : eligible.length
        ? "Only staff delivery is available. Select it manually."
        : "No active delivery method matches this subtotal.",
  };
}

export default function useOrderShipping({
  orderId,
  orderLines,
  customer,
  paused,
}) {
  const client = useApolloClient();
  const manual = useRef(null);
  const version = useRef(0);
  const [state, setState] = useState({});
  const enabled = !!orderId && orderLines.length > 0 && !paused;

  const loadShippingMethods = useCallback(
    async (requested) => {
      if (!enabled) return;
      const request = ++version.current;
      const current = () => request === version.current;
      const savedId =
        manual.current?.orderId === orderId ? manual.current.id : null;
      let manualId = requested?.id ?? savedId;
      setState({ loading: true });
      try {
        // A shipping update can refresh Saleor's draft prices. Re-evaluate once.
        for (let pass = 0; pass < 2; pass++) {
          const result = await client.query({
            query: GET_SHIPPING_METHODS,
            variables: { id: orderId },
            fetchPolicy: "no-cache",
            context: { queryDeduplication: false },
          });
          if (!current()) return;
          if (result.error) throw result.error;
          const choice = selectShipping(result.data?.order, manualId);
          const { method, methods, message, subtotal } = choice;
          manualId = choice.manualId;
          if (!method) {
            manual.current = null;
            setState({ methods, message });
            return;
          }
          const response = await client.mutate({
            mutation: SHIPPING_METHOD_UPDATE,
            variables: { id: orderId, input: { shippingMethod: method.id } },
          });
          if (!current()) return;
          const payload = response.data?.orderUpdateShipping;
          if (response.error || payload?.errors?.length || !payload?.order) {
            throw new Error(
              payload?.errors?.[0]?.message ||
                "Could not apply delivery method.",
            );
          }
          const updated = payload.order;
          if (updated.subtotal?.gross?.amount !== subtotal) continue;
          const shippingAmount = updated.shippingPrice?.gross?.amount;
          const totalAmount = updated.total?.gross?.amount;
          if (
            !Number.isFinite(shippingAmount) ||
            shippingAmount < 0 ||
            !Number.isFinite(totalAmount) ||
            shippingAmount !== method.price.amount
          ) {
            throw new Error(
              "Saleor did not confirm the expected delivery charge.",
            );
          }
          manual.current = manualId ? { orderId, id: manualId } : null;
          setState({
            methods,
            method,
            summary: { shippingAmount, totalAmount, subtotal },
          });
          return;
        }
        throw new Error("Order prices changed. Retry delivery calculation.");
      } catch (error) {
        if (!current()) return;
        manual.current = null;
        setState({ message: error.message || "Could not calculate delivery." });
      }
    },
    [client, enabled, orderId],
  );

  // Both a fresh line list and a saved address (even for the same user) invalidate the quote.
  useLayoutEffect(() => {
    if (enabled) loadShippingMethods();
    else {
      if (!orderLines.length) manual.current = null;
      setState({});
    }
    return () => {
      version.current++;
    };
  }, [enabled, loadShippingMethods, orderLines, customer]);

  return {
    shippingMethods: state.methods ?? [],
    selectedShippingMethod: enabled && state.method,
    shippingSummary: enabled && state.summary,
    shippingMessage: state.message,
    isApplyingShipping: !!state.loading,
    loadShippingMethods,
  };
}
