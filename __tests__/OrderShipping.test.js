import React from "react";
import { act, create } from "react-test-renderer";
import { useApolloClient } from "@apollo/client/react";
import useOrderShipping from "../src/hook/useOrderShipping";
import { saveDraftAddress } from "../src/utils/saveDraftAddress";

jest.mock("@apollo/client/react", () => ({ useApolloClient: jest.fn() }));
jest.mock("../src/graphql/Query", () => ({ GET_SHIPPING_METHODS: "methods" }));
jest.mock("../src/graphql/Mutation", () => ({
  SHIPPING_METHOD_UPDATE: "apply",
}));

const rate = (id, amount, limits = {}) => ({
  id,
  name: id,
  price: { amount },
  active: true,
  ...limits,
});
const paid = rate("paid", 30, { maximumOrderPrice: { amount: 299 } });
const free = rate("free", 0, { minimumOrderPrice: { amount: 299 } });
const staff = rate("Free (Staff)", 0);
const address = {
  country: { code: "IN" },
  streetAddress1: "Test",
  city: "Pune",
};
const money = (amount) => ({ gross: { amount } });
let root, quote, order, client;
function Screen(props) {
  quote = useOrderShipping(props);
  return null;
}
async function render(amount, line = {}, props = {}) {
  order.subtotal = money(amount);
  await act(async () => {
    const element = (
      <Screen orderId="draft" orderLines={[{ id: 1, ...line }]} {...props} />
    );
    if (root) root.update(element);
    else root = create(element);
  });
}
beforeEach(() => {
  jest.spyOn(console, "log").mockImplementation(() => {});
  order = { shippingAddress: address, shippingMethods: [staff, paid, free] };
  client = {
    query: jest.fn(async () => ({ data: { order } })),
    mutate: jest.fn(async ({ variables }) => {
      const amount = order.shippingMethods.find(
        (m) => m.id === variables.input.shippingMethod,
      ).price.amount;
      return {
        data: {
          orderUpdateShipping: {
            errors: [],
            order: {
              subtotal: order.subtotal,
              shippingPrice: money(amount),
              total: money(order.subtotal.gross.amount + amount),
            },
          },
        },
      };
    }),
  };
  useApolloClient.mockReturnValue(client);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  jest.restoreAllMocks();
});
test.each([
  [298.99, 30],
  [299, 0],
  [300, 0],
])("subtotal %s charges %s", async (subtotal, charge) => {
  await render(subtotal);
  expect(quote.shippingSummary).toEqual({
    subtotal,
    shippingAmount: charge,
    totalAmount: subtotal + charge,
  });
  expect(quote.selectedShippingMethod).toBe(charge ? paid : free);
});
test("quantity and variant edits cross the threshold both ways", async () => {
  await render(150, { quantity: 1 });
  await render(300, { quantity: 2 });
  await render(200, { quantity: 2, variantId: "small" });
  expect(
    client.mutate.mock.calls.map(([v]) => v.variables.input.shippingMethod),
  ).toEqual(["paid", "free", "paid"]);
});
test("missing address blocks confirmation", async () => {
  order.shippingAddress = null;
  await render(100);
  expect(quote.shippingMessage).toBe("Select address");
  expect(quote.shippingSummary).toBeFalsy();
  expect(client.mutate).not.toHaveBeenCalled();
});
test("manual staff option persists only while active", async () => {
  await render(120);
  await act(async () => quote.loadShippingMethods(staff));
  await render(130);
  expect(quote.selectedShippingMethod).toBe(staff);
  order.shippingMethods = [{ ...staff, active: false }, paid, free];
  await render(140);
  expect(quote.selectedShippingMethod).toBe(paid);
});
test.each([
  "empty",
  "fetch",
  "apply",
  "missing price",
  "staff only",
  "inactive",
])("%s clears old quote", async (issue) => {
  await render(300);
  if (issue === "empty") order.shippingMethods = [];
  if (issue === "fetch")
    client.query.mockRejectedValueOnce(new Error("offline"));
  if (issue === "apply")
    client.mutate.mockResolvedValueOnce({
      data: { orderUpdateShipping: { errors: [{ message: "Rejected" }] } },
    });
  if (issue === "missing price")
    client.mutate.mockResolvedValueOnce({
      data: {
        orderUpdateShipping: {
          order: { subtotal: money(100), total: money(100) },
        },
      },
    });
  if (issue === "staff only") order.shippingMethods = [staff];
  if (issue === "inactive")
    order.shippingMethods = [{ ...paid, active: false }];
  await render(100);
  expect(quote.shippingMessage).toBeTruthy();
  expect(quote.shippingSummary).toBeFalsy();
  expect(quote.selectedShippingMethod).toBeFalsy();
  if (issue === "empty") expect(quote.shippingMessage).toMatch(/warehouse/);
});
test("save verifies both IN addresses and rejects Saleor errors", async () => {
  const update = jest.fn(async () => ({
    data: {
      draftOrderUpdate: {
        order: {
          id: "draft",
          shippingAddress: address,
          billingAddress: address,
        },
      },
    },
  }));
  await saveDraftAddress(update, "draft", { id: "user" }, address);
  expect(update.mock.calls[0][0].variables.input).toMatchObject({
    user: "user",
    billingAddress: { country: "IN" },
    shippingAddress: { country: "IN" },
  });
  update.mockResolvedValueOnce({
    data: { draftOrderUpdate: { errors: [{ message: "Invalid" }] } },
  });
  await expect(
    saveDraftAddress(update, "draft", { id: "user" }, address),
  ).rejects.toThrow("Invalid");
});

test("an older quote cannot replace the new address quote", async () => {
  const lines = [{ id: "unchanged", quantity: 1 }];
  let resolveOld;
  client.query.mockReturnValueOnce(
    new Promise((resolve) => {
      resolveOld = resolve;
    }),
  );
  await render(
    120,
    {},
    { orderLines: lines, customer: { id: 8, address: "old" } },
  );
  expect(quote.isApplyingShipping).toBe(true);
  order.shippingMethods = [staff, paid];
  await render(
    120,
    {},
    { orderLines: lines, customer: { id: 8, address: "new" } },
  );
  await act(async () =>
    resolveOld({ data: { order: { ...order, shippingMethods: [] } } }),
  );
  expect(quote.selectedShippingMethod).toBe(paid);
  expect(client.mutate).toHaveBeenCalledTimes(1);
});
test("a paused order never queries or applies delivery", async () => {
  await render(120, {}, { paused: true });
  expect(client.query).not.toHaveBeenCalled();
  expect(client.mutate).not.toHaveBeenCalled();
});
