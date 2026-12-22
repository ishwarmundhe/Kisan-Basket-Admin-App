// Assign the customer and both addresses atomically, so a failed save cannot
// leave the previous customer's delivery address on a newly assigned user.
export async function saveDraftAddress(update, orderId, customer, address) {
  if (!address?.streetAddress1 || address.country?.code !== "IN") {
    throw new Error("Select a customer with a valid Indian delivery address.");
  }
  const {
    firstName,
    lastName,
    phone,
    streetAddress1,
    streetAddress2,
    city,
    postalCode,
  } = address;
  const payload = {
    firstName,
    lastName,
    phone,
    streetAddress1,
    streetAddress2,
    city,
    postalCode,
    country: "IN",
    countryArea: address.countryArea || "Maharashtra",
  };
  const result = await update({
    variables: {
      id: orderId,
      input: {
        user: customer.id,
        billingAddress: payload,
        shippingAddress: payload,
      },
    },
  });
  const saved = result.data?.draftOrderUpdate;
  if (
    result.error ||
    saved?.errors?.length ||
    saved?.order?.id !== orderId ||
    ![saved.order.shippingAddress, saved.order.billingAddress].every(
      (item) => item?.country?.code === "IN" && item.streetAddress1,
    )
  ) {
    throw new Error(
      saved?.errors?.[0]?.message || "Could not save both order addresses.",
    );
  }
  return { ...customer, shippingAddress: saved.order.shippingAddress };
}
