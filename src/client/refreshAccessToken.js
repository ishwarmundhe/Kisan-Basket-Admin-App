import { GRAPHQL_BASE_URL } from "@env";
import { toast } from "sonner-native";
import { localStore } from "../utils/localStore";
import { callLogout, updateContextToken } from "../constant/AuthService";

const REFRESH_QUERY = `
  mutation refreshToken($refreshToken: String!) {
    tokenRefresh(refreshToken: $refreshToken) {
      token
      errors { code field message }
    }
  }
`;

let inFlight = null;

const endSession = async (message) => {
  toast.error("Session expired. Please log in again.");
  await callLogout();
  throw new Error(message);
};

const refresh = async () => {
  const refreshToken = await localStore.getRefreshToken();
  if (!refreshToken) return endSession("No refresh token available");

  // Plain fetch, so a failing refresh can't re-enter the Apollo or Axios handlers.
  const response = await fetch(GRAPHQL_BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: REFRESH_QUERY, variables: { refreshToken } }),
  });
  const payload = (await response.json())?.data?.tokenRefresh;

  // The user may have logged out, or switched account, while we were waiting.
  if ((await localStore.getRefreshToken()) !== refreshToken) {
    throw new Error("Session changed during token refresh");
  }
  if (payload?.errors?.length) return endSession(payload.errors[0].message);
  if (!payload?.token) throw new Error("Token refresh returned no token");

  await localStore.setToken(payload.token);
  updateContextToken(payload.token);
  return payload.token;
};

/**
 * Refreshes the access token in storage, AuthContext and Redux. Concurrent
 * callers share one request. Rejects on failure, and logs out only when the
 * session is really over, not on a network or server error.
 */
export const refreshAccessToken = () => {
  if (!inFlight) {
    inFlight = refresh().finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
};
