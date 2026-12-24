# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

React Native CLI 0.82 (not Expo) staff app for Kisan Basket: grocery orders, customers, stock, payments, delivery riders/COD, an expense ledger and WhatsApp support chat. The code is JS/JSX; there is almost no TypeScript. The commerce backend is Saleor (GraphQL).

**`brain.md` is the detailed engineering guide**: REST endpoints, order/shipping rules, env variables, native build facts and known limitations. Read the relevant section before changing a workflow, and update it when you change a route, endpoint, persistence key, business rule or build setting.

## Commands

```sh
npm ci                                          # postinstall patches Firebase Kotlin (scripts/patchFirebase.js)
bundle install && (cd ios && bundle exec pod install)
npm start -- --reset-cache                      # reset is required after editing .env
npm run android
npm run ios

npm test                                        # all tests
npx jest OrderShipping                          # one file
npx jest OrderShipping -t "name of test"        # one test

(cd android && ./gradlew assembleRelease)       # APK; bundleRelease for AAB
```

- `__tests__/App.test.tsx` is a known failure (`RNGestureHandlerModule` is not mocked). All other suites should pass.
- `npm run lint` fails because the repo has no ESLint config.
- Android release builds are currently signed with the debug keystore.

## Architecture

### Four backends, each with its own client and auth

Base URLs come from the git-ignored `.env`, imported through `@env` (react-native-dotenv). Undefined variables don't raise an error.

| Client | Used for | Env var | Auth header, token source |
|---|---|---|---|
| Apollo, `src/client/client.js` | Orders, products, customers, chat | `GRAPHQL_BASE_URL` | `JWT`, AsyncStorage |
| RTK Query, `src/services/ledgerApi.js` | Expense ledger | `GRAPHQL_BASE_URL_LEDGE` (REST, despite the name) | `JWT`, Redux |
| RTK Query, `src/services/deliveryApi.js` | Riders, assignments, COD, AI order parser | `URL` | `JWT`, AsyncStorage |
| Axios, `src/axiosServices/` | Delivery slots, purchase prices, PDF reports | `API_BASE_URL` | `Bearer`, AsyncStorage |

GraphQL documents live in `src/graphql/`. Import Apollo hooks from `@apollo/client/react` (Apollo 4), not `@apollo/client`. Saleor mutations can succeed at transport level and still fail, so check the payload's `errors` too.

### Auth state is held in three places

The session lives in AsyncStorage (`src/utils/localStore.js`), `AuthContext` (`src/constant/AuthProvider.js`) and the Redux `auth` slice, and all three must stay in sync. `AuthContext.token` alone decides whether `Navigation.jsx` shows `AuthStack` or `RootStack`; dispatching the Redux `logout` does not leave the signed-in screens. Non-React code should use the callbacks in `src/constant/AuthService.js`. Logout deletes every AsyncStorage key except `theme`.

Apollo and Axios share `src/client/refreshAccessToken.js`: concurrent failures trigger one refresh, then each request is replayed once. It logs out only when the refresh token is missing or rejected, not on network errors. `ledgerApi.js` and `AuthProvider.refreshUserToken` (called by `useTokenManager` at startup and on foregrounding) still have their own refresh code, and `deliveryApi.js` has none.

### Navigation

`RootStack.jsx` holds all pushed screens plus `MainTabs` (`BottomTabStack.jsx`). Route names have inconsistent casing and spelling (`createOrder`, `editVarient`, `StockManagement`), and `allOrders` (stack) and `AllOrders` (tab) are different routes to the same screen. Both navigators wrap every screen in an error boundary through `screenLayout`.

### Order flow

`Order.jsx` (Home) creates a Saleor draft, `CreateOrder.jsx` edits it, and `draftOrderComplete` confirms it with a date and slot.

- `src/hook/useOrderShipping.js` picks and applies the delivery charge whenever lines or customer change. Confirmation is blocked until the server confirms the charge. Never treat missing shipping data as free delivery. It uses request versioning to drop stale responses; keep that when editing.
- `Order.jsx` and `AllOrdersScreen.jsx` implement the same order actions separately, so apply changes to both.
- `globalRefresh` in `AuthContext` tells the order screens to refetch. Apollo and RTK Query caches do not invalidate each other.

### Chat and notifications

Chat uses polling, not subscriptions. Notifications come from two sources, FCM (`fcmService.js`, plus the background handler in `index.js`) and polling (`useChatNotificationWatcher`). They use the conversation ID as the notification ID so they replace each other instead of duplicating. Taps go through `src/services/pendingNavigation.js`, which queues the target until the signed-in navigator is mounted.

## UI conventions

- Screens use `StyleSheet`/inline styles with colors from `useTheme()` (`src/constant/ThemeContext.js`), and must work in light and dark. NativeWind is configured but screens barely use it, and the Tailwind palette is separate from the runtime theme.
- `AdminDesign.test.js` enforces 4.5:1 contrast on paired theme colors.
- Use `toast` from `sonner-native` for feedback and `ThemedDatePicker` for dates.
- Many files in `src/components/ui/` are unused; check for imports before building on one. `scrap.tsx` is not part of the app.
