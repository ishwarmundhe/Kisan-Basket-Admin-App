import { gql } from "@apollo/client";
import { setLogout, setTokenUpdater } from "../src/constant/AuthService";

const mockStore = {};
jest.mock("sonner-native", () => ({ toast: { error: jest.fn() } }));
jest.mock("../src/utils/localStore", () => {
  const localStore = {
    getToken: async () => mockStore.token,
    setToken: async (token) => {
      mockStore.token = token;
    },
    getRefreshToken: async () => mockStore.refreshToken,
  };
  return { __esModule: true, localStore, default: localStore };
});

// React Native defines navigator, Jest doesn't, and ApolloClient reads it on creation.
global.navigator = global.navigator ?? { userAgent: "" };
const { client } = require("../src/client/client");
const axiosInstance = require("../src/axiosServices/axiosInstance").default;

const QUERY = gql`
  query Shop {
    shop {
      name
    }
  }
`;
const EXPIRED = { errors: [{ message: "Signature has expired" }] };
const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const logout = jest.fn(async () => {});
const updateToken = jest.fn();
const originalFetch = global.fetch;
let refreshReply, expiredReply, refreshCount, apolloTokens;

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(mockStore, { token: "old", refreshToken: "refresh" });
  setLogout(logout);
  setTokenUpdater(updateToken);
  refreshCount = 0;
  apolloTokens = [];
  refreshReply = () => reply({ data: { tokenRefresh: { token: "new", errors: [] } } });
  expiredReply = () => reply(EXPIRED);
  global.fetch = jest.fn(async (_url, options) => {
    if (options.body.includes("tokenRefresh")) {
      refreshCount++;
      return refreshReply();
    }
    const auth = options.headers.authorization;
    apolloTokens.push(auth);
    return auth === "JWT new"
      ? reply({ data: { shop: { __typename: "Shop", name: "KB" } } })
      : expiredReply();
  });
  axiosInstance.defaults.adapter = async (config) => {
    const status = config.headers.Authorization === "Bearer new" ? 200 : 401;
    const response = { status, data: "ok", config, headers: {} };
    if (status === 200) return response;
    throw Object.assign(new Error("401"), { config, response });
  };
});
afterAll(() => {
  global.fetch = originalFetch;
});

const query = () =>
  client.query({
    query: QUERY,
    fetchPolicy: "no-cache",
    context: { queryDeduplication: false },
  });

test("Apollo refreshes and replays with the new token", async () => {
  const { data } = await query();
  expect(data.shop.name).toBe("KB");
  expect(apolloTokens).toEqual(["JWT old", "JWT new"]);
  expect(updateToken).toHaveBeenCalledWith("new");
  expect(logout).not.toHaveBeenCalled();
});

test("Apollo also refreshes when expiry arrives as a non-2xx response", async () => {
  expiredReply = () => reply(EXPIRED, 400);
  expect((await query()).data.shop.name).toBe("KB");
});

test("Axios refreshes and replays with the new token", async () => {
  expect((await axiosInstance.get("/slots/")).data).toBe("ok");
  expect(mockStore.token).toBe("new");
  expect(logout).not.toHaveBeenCalled();
});

test("concurrent failures across both clients share one refresh", async () => {
  await Promise.all([query(), query(), axiosInstance.get("/"), axiosInstance.get("/slots/")]);
  expect(refreshCount).toBe(1);
});

test("a rejected refresh token logs out once and fails every request", async () => {
  refreshReply = () =>
    reply({ data: { tokenRefresh: { token: null, errors: [{ message: "Invalid token" }] } } });
  const results = await Promise.allSettled([query(), query(), axiosInstance.get("/")]);
  expect(results.map((r) => r.status)).toEqual(["rejected", "rejected", "rejected"]);
  expect(logout).toHaveBeenCalledTimes(1);
});

test("a network failure during refresh keeps the session", async () => {
  refreshReply = () => {
    throw new TypeError("Network request failed");
  };
  await expect(query()).rejects.toThrow("Signature has expired");
  await expect(axiosInstance.get("/")).rejects.toThrow("Network request failed");
  expect(logout).not.toHaveBeenCalled();
});

test("a repeated 401 after refresh is not retried forever", async () => {
  refreshReply = () => reply({ data: { tokenRefresh: { token: "still-bad", errors: [] } } });
  await expect(axiosInstance.get("/")).rejects.toThrow("401");
  await expect(query()).rejects.toThrow("Signature has expired");
  expect(refreshCount).toBe(2);
});

test("logging out mid-refresh does not restore the token", async () => {
  refreshReply = () => {
    Object.assign(mockStore, { token: null, refreshToken: null });
    return reply({ data: { tokenRefresh: { token: "new", errors: [] } } });
  };
  await expect(axiosInstance.get("/")).rejects.toThrow("Session changed");
  expect(mockStore.token).toBeNull();
  expect(updateToken).not.toHaveBeenCalled();
});
