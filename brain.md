# Kisan Basket Admin · engineering guide

**Scope** — React Native staff client. Reviewed 2026-12-22 against HEAD `07ff8a6` **plus local changes**, including untracked hooks, components and tests. Paths are relative to the repository root. A clean checkout of that commit differs. Verify changed sections against the working tree before relying on them.

## Project purpose

Staff create and manage grocery orders, customers, stock, purchase prices, payments, rider assignments, cash deposits, accounting entries and WhatsApp support. The mobile client coordinates separate commerce, reporting, ledger and delivery interfaces. The backend owns persisted business records and calculated order totals.

## High-level architecture and dependency graph

- Android MainActivity / iOS AppDelegate → `index.js` → `App.jsx` → `src/navigation/Navigation.jsx` → stack or tab → screen → hooks and components.
- Commerce and chat screens → Apollo React hooks or imperative client → `src/graphql/` documents → `src/client/client.js` → GraphQL → InMemoryCache or direct result → render/refetch.
- Ledger and delivery screens → generated RTK Query hooks → `src/redux/store.js` middleware and API reducers → REST → cached results and tag invalidation → subscribed views.
- Slots, purchase data and reports → `src/axiosServices/services.js` → `axiosInstance.js` → REST → component state or file output.
- Notifications → Firebase Messaging / Notifee or Apollo polling → pending navigation → thread. No GraphQL subscription is required by this flow.

**Technology stack** — React Native CLI 0.82.1, React 19.1.1, primarily JS/JSX, React Navigation 7 native stacks and bottom tabs, Apollo Client 4, GraphQL 16, Redux Toolkit 2, React Redux 9, Axios 1, AsyncStorage 2. UI uses StyleSheet, NativeWind/Tailwind 3, Paper MD3, Reanimated 4, Worklets, Gesture Handler, safe areas, keyboard controller, icons and SVG. See `package.json` for declared ranges and `package-lock.json` for resolved npm versions.

## Folder responsibilities and important files

| Location | Start here for |
|---|---|
| `src/constant/` | AuthProvider, AuthService callbacks, ThemeContext, colors and screen constants. Navigator registrations define actual routes. |
| `src/redux/`, `src/services/` | Auth mirror, ledgerApi and deliveryApi, FCM, local notifications, active conversation and pending taps |
| `src/screens/auth/`, `src/screens/theme/` | Login and appearance settings |
| `src/screens/app/orderTab/` | Order.jsx dashboard, CreateOrder.jsx editor, AllOrdersScreen, PendingPaymentScreen, stock, reports, settings and profile. Check component/ and inline JSX before editing similar helpers. |
| `src/screens/app/` | customerTab, productsTab, deliveryTab/tabs, whatsappChat and Performance.jsx |
| `src/screens/admin/` | LedgerAdminScreen and components for summaries, entries, types and categories |
| `src/components/custom/`, `src/components/ui/` | Shared sheets, customer/product selectors, tables and UI primitives. Many UI files have no apparent import from the entry point. |
| `src/hook/`, `src/utils/` | Stateful orchestration vs storage, address, stock, invoice and chat helpers |
| `src/assets/`, `src/theme/`, `src/lib/` | Visual resources and supporting utilities. Runtime theme comes from ThemeContext. |
| `android/`, `ios/`, `scripts/`, `__tests__/` | Native hosts, dependency patch and regression tests |

## Execution flow, routing and state ownership

1. Both hosts launch `kisan_basket_adminapp` from `app.json`. Before AppRegistry registration, index registers FCM background handling, Notifee presses and a foreground service runner.
2. App error boundary → gesture/safe area roots → Apollo → Redux → ThemeProvider → Paper/status bar/Sonner → AuthProvider → KeyboardProvider → navigation boundary → AppInitializer (`useTokenManager`) → Navigation. Screen boundaries are keyed by route.
3. `utils/localStore.js` persists `token`, `refreshToken`, JSON `user` and `theme`. AuthProvider restores only with token and user, mirrors both into Redux and ends loading even after a read error. Navigation shows a spinner during hydration, then selects the stack using **AuthContext.token**. Redux alone cannot switch stacks.
4. AuthStack exposes `Login`. Email/password → `tokenCreate` → inspect payload errors → context login persists session and updates both state layers. Logout clears context and Redux auth and removes **every AsyncStorage key except theme**. New persisted features must account for this.
5. RootStack opens `MainTabs` → `Home`, `AllOrders`, `PendingPayment`, `Ledger`, `Delivery`. Other root routes are `StockManagement`, `StockManagementDetail`, `createOrder`, `Settings`, `profile`, `ProductList`, `customer`, `allOrders`, `purchasePriceOrder`, `createCustomer`, `editVarient`, `Performance`, `LedgerFull`, `WhatsAppChat`, `WhatsAppChatThread`. Preserve case and spelling. The two orders routes reuse AllOrdersScreen, and both ledger routes use LedgerAdminScreen.
6. Screen state owns forms, selections, modals and pagination. Context `globalRefresh` signals dashboard refresh on focus. Apollo and RTK caches are independent. Theme mode light/dark/auto resolves against the OS with light fallback and feeds navigation, Paper and themed styles.

## Request lifecycle, configuration and environment variables

Babel imports `@env` from ignored root `.env` using react-native-dotenv with undefined values allowed. Validate each target before bundling. Restart Metro with reset cache after changes. Never embed privileged secrets or copy local values into docs.

| Variable | Consumer and authorization | Recovery |
|---|---|---|
| `GRAPHQL_BASE_URL` | Apollo error → auth → HTTP links. AsyncStorage token as `JWT <token>`. Also raw POST for tokenRefresh. | Expiry-message handler attempts queued refresh and replay. See caveats below. |
| `GRAPHQL_BASE_URL_LEDGE` | Ledger REST despite its name. Redux auth token as JWT. | HTTP 401 queues concurrent calls, refreshes via GraphQL, updates storage/Redux and retries. Failure clears storage and Redux auth. |
| `URL` | Delivery and parser REST. AsyncStorage JWT per request. | Logs failed responses, no refresh in this base query. |
| `API_BASE_URL` | Axios JSON requests, 30 s timeout, AsyncStorage `Bearer <token>`. | 401 retry queue uses AuthService callbacks. Missing client export blocks refresh. |
| `CHANNEL` | Catalog and stock query channel | Separate from the selected draft channel ID. Verify both when prices or inventory differ. |
| `API_KEY` | Present locally, no active import found | Purpose unknown |

**Session timing** — useTokenManager decodes JWT expiry on effect setup and resume from background/inactive. Under 120 seconds remaining triggers AuthProvider.refreshUserToken. It posts `tokenRefresh(refreshToken)`, writes the access token to storage/context/Redux or logs out on failure. No continuous expiry timer. Decoding is not signature verification.

## Database design and API contracts

No backend schema, migrations, ORM or local relational database found. These are client-visible relationships only. Server constraints, transactional guarantees and complete enums are unknown. Treat GraphQL IDs as opaque. Keep REST identifiers distinct.

- Customer → addresses. Draft/order → channel, customer, billing/shipping addresses, metadata, lines, shipping methods and totals. Line → product variant and quantity. Variant → channel pricing and warehouse stocks. Fulfillment allocates order lines to warehouses.
- Delivery order → assignment → rider. COD records track cash collection/deposit. Ledger entries carry date, entry type, category and amount. Conversation → customer context and messages.
- `src/graphql/Query.js` and `Mutation.js` define variables and selected fields. Use exported constants to locate callers because operation names repeat. Order/product/customer connections use edges and nodes where selected. Money often uses `gross.amount`, shipping candidate prices use `price.amount`. Check transport errors **and** mutation payload `errors` before success.
- `src/graphql/WhatsAppChat.js` uses `whatsAppConversations`, `whatsAppConversation(id)`, `whatsAppMessages(conversationId, first)`, canned responses and **`whatsappTemplates(isActive: true)`**. Preserve casing. Mutations cover sending text/templates, updating conversations, marking read and internal notes. Use only selected customer fields.

### REST quick reference

| Base | Paths and payloads |
|---|---|
| Axios | GET `/slots/`, GET `/` with optional date or start_date/end_date, PUT `/{id}/update/` with purchase_price and selling_price. GET `/reports/daily/?date=…` or `/reports/range/?start_date=…&end_date=…` returns arraybuffer. |
| Ledger | GET `/entries/?date=…`, `/entries/summary/?date=…`, `/types/`, `/categories/`. For each resource use GET `/{resource}/{id}/`, POST `/{resource}/create/`, PUT or DELETE `/{resource}/{id}/update/` or `delete/` respectively. Dropdown search uses `/entry-types/dropdown/` or `/categories/dropdown/` with search. |
| Delivery under `/api/delivery/staff/` | GET riders/ with approval_status or q, POST register/ or riders/{id}/approve/ or reject/. Approval requires channel_id and warehouse_id. GET orders/ with delivery_date, q, page and page_size (defaults 1 and 50). POST assign/ with order_id and rider_id or bulk-assign/ with order_ids and rider_id. PATCH assign/{assignmentId}/ for reassignment. |
| Cash and parser | Staff GET cod/ filters by status (collected/deposited) or rider_id. POST cod/{id}/verify/. Separately POST `/api/order-parser/parse/` with `{text}`. |

## Data flow overview and key business logic

### Draft to confirmed order

1. Home channel selection → `draftOrderCreate({channelId})` → `createOrder` with `order_id`. CreateOrder loads server details and products. `utils/Stock.js` requires a non-null gross price and positive quantityAvailable when known. Missing stock quantity is allowed. Products without eligible variants drop out.
2. Add/update/delete lines and refetch order details. Variant replacement adds then deletes in separate calls. Reconcile the draft if only one succeeds. Parser input uses the first order from an ok response, displays unmatched items, maps order_lines and can search for a customer and save an address. Parsing alone does not complete the draft.
3. `utils/saveDraftAddress.js` requires streetAddress1 and country IN. Sends user and both addresses together via draftOrderUpdate, defaults missing countryArea to Maharashtra and validates returned order ID and both addresses.
4. `hook/useOrderShipping.js` requires an ID, lines and unpaused editor. It reloads on line/customer changes. Query GET_SHIPPING_METHODS without cache or deduplication. Require address and finite gross subtotal. Keep active methods with ID, finite nonnegative price and inclusive optional min/max. Prefer an eligible manual choice for this order, otherwise cheapest non-staff. Staff means name matches /staff/i or metadata visibility=staff. Staff-only results require manual selection.
5. Apply orderUpdateShipping with shippingMethod ID. Retry once if subtotal changed. Require matching server charge and finite total before publishing shippingSummary. Request versions ignore stale responses but cannot undo server writes. Missing summary or busy state blocks confirmation. Never infer free shipping from missing data.
6. Slots come from Axios. `draftOrderComplete(id,date,slot)` → check errors → globalRefresh and success UI → `useOrderConfirmationReturn` waits 2 seconds, checks focus, goes back or replaces with MainTabs. Cleanup cancels timer. Cancellation mode uses orderCancel, deleting a draft uses draftOrderDelete.

### Other workflows

- **Orders** — Order.jsx and AllOrdersScreen.jsx have parallel actions. Check both for changes. Existing orderConfirm differs from draft completion. Fulfillment selects lines with quantityToFulfill > 0 and assigns that quantity to the selected warehouse. Invoice.js can confirm an UNCONFIRMED order before invoiceRequest, then downloads to cache and opens native sharing.
- **Pending payment** — initial query filters UNFULFILLED/FULFILLED/PARTIALLY_FULFILLED and NONE/PARTIAL charge status. Local predicate excludes paid and excluded statuses. Total sums full gross amounts on loaded matching rows, so it may differ from outstanding balance. Pull refresh uses a different filter. Check cursor merging and orderMarkAsPaid together.
- **Catalog and reports** — StockManagementDetailScreen converts warehouse inputs to integer quantities, blank to zero, for variant stock updates. DownloadOrderDetails handles purchase data and report files. Performance.jsx passes created-date bounds as YYYY-MM-DD.
- **Delivery** — Orderstab merges pages by order_id, tracks selected IDs in a Set and passes assignment_id as the update endpoint's orderId argument. Rider, order and COD mutations invalidate separate tags. Registration currently invalidates Orders. Check rider refresh explicitly.
- **Ledger** — Overview and Entries are visible. Types and Categories have components but their tab buttons are commented out. Entry writes parse amount and invalidate Entries and Summary. Type/category writes invalidate their own tags.

## External integrations and performance

- Chat list and thread use `useChatPollInterval` only while focused and foregrounded. Configured list/message windows are 50/100 and intervals 8 s/3 s. List access errors must hide cached conversations. Thread media uses native image/video rendering.
- Separate authenticated `useChatNotificationWatcher` starts notification setup and requests a foreground service. It polls 30 conversations network-only every 8 s, seeds last-message IDs on first fetch, then notifies unseen INBOUND last messages outside the active thread. It can miss intermediate messages. The seen-ID Set grows in memory. Check overlap with FCM and battery use.
- `services/fcmService.js` handles messaging while signed in. Index skips drawing notification payloads in background and displays data-only messages with Notifee using conversationId or threadId. `pendingNavigation.js` retains one in-memory target with conversationId and title until the route exists and navigation is ready. Test cold, background and logged-out taps separately.
- Preserve debounced searches, paged lists, stable IDs, timer/listener cleanup and explicit refresh after writes. Check repeated focus fetches before adding polling. Avoid logging full responses when profiling.

## Coding standards, naming and reusable patterns

Follow adjacent functional components, hooks, camelCase handlers, PascalCase components and uppercase GraphQL constants. Existing filenames vary in case and spelling. Match imports exactly. Keep REST snake_case at transport boundaries. Use useTheme and semantic colors, ThemedDatePicker for shared date behavior and Sonner for feedback. Register new RTK APIs with both reducer and middleware. Prefer pure selectors with tests for pricing and eligibility. No enforced formatting configuration verified.

## Error handling, security and known limitations

- `src/errorBoundry/ErrorBoundry.jsx` isolates render failures at app, navigation and route level with manual recovery. Event handlers, async rejections, pre-mount imports and native failures require separate handling. Distinguish loading, empty, denied and retry states.
- Axios imports `bareClient` but client.js exports only `client`. Apollo's expiry handler reads `graphQLErrors` despite the Apollo 4 dependency. Verify error shape before trusting replay. Its failure branch does not drain waiting requests. Refresh queues are independent across clients.
- Apollo and ledger can change Redux/storage without updating AuthContext. Logout does not explicitly purge Apollo or RTK caches. Test account switches and concurrent expiry for stale access and data leakage.
- Tokens are in AsyncStorage with no app-level encryption shown. Android allows cleartext traffic. FCM tokens and message data are logged. Restrict logs, require secure endpoints and verify server authorization independently of route visibility. Treat customer addresses, invoices and chat previews as sensitive.

## Build configuration, common commands and testing strategy

Node >=20. Metro wraps NativeWind with global.css and transforms SVG as source. Babel applies RN, NativeWind, dotenv and Reanimated. npm postinstall runs `scripts/patchFirebase.js` to patch a nullable Kotlin rejection code in Firebase app sources when the expected text matches. Recheck after upgrades.

| Task | Run from repository root |
|---|---|
| Install locked JS dependencies | `npm ci` |
| iOS dependencies | `bundle install && (cd ios && bundle exec pod install)` |
| Metro | `npm start` or `npm start -- --reset-cache` |
| Native debug | `npm run android` or `npm run ios` |
| Regression | `npm test -- --runInBand --watchman=false` or append `OrderShipping` for a focused run |
| Static checks | `npm run lint` |
| Android artifacts | `(cd android && ./gradlew assembleRelease)` or `(cd android && ./gradlew bundleRelease)` |

Jest 29 uses the RN preset and JSX Babel transform. Review baseline — 42 tests passed across six suites covering shipping/address races, confirmation return, design/theme, date picker, chat denial and boundaries. App.test.tsx failed before tests because RNGestureHandlerModule was unavailable. ESLint 8 found no configuration. Neither full check is green. No automated native E2E suite found.

## CI/CD pipeline and deployment

No checked-in CI workflow, Fastlane lane or release automation found. Commands above are local build paths. Distribution history, production endpoints, credentials, backend schema/version, CI outside the repo and rollback procedures are unknown.

- **Android** — com.kisanbasket.adminapp, version 1.0 (1), Gradle 8.13, Kotlin 2.1.20, SDK min 24 / compile and target 36, Hermes enabled, arm64-v8a and x86_64. App uses root NDK 27.1.12297006 despite a separate 26.1 property. Google Services JSON is tracked. **Release uses debug signing and minification is disabled.** Configure protected release signing and verify version and service configuration before distribution.
- **iOS** — same bundle ID and version/build in the reviewed project, deployment target 15.1. Podfile uses dynamic frameworks and custom linker flags. Open the generated workspace in Xcode, verify signing and capabilities, archive Release and validate before upload. AppDelegate loads Metro in debug and main.jsbundle in release. No tracked GoogleService-Info.plist or explicit Firebase setup in AppDelegate found. FCM registration with a backend and iOS push delivery remain unverified.
- **Release checks** — on both platforms exercise restore/expiry/logout, address and shipping thresholds, duplicate submission, payment and fulfillment, assignment and deposit, chat permissions and taps, file sharing, dark mode and offline failures. Use authorized test records. Native builds and live API behavior were not validated in this review.

## Maintenance guidelines

Update the affected section in the same change as a route, provider, endpoint, persistence key, business invariant or build setting. Trace from registered caller through transport to cache and visible result. Verify duplicate screen paths and disabled UI before assuming reachability. Add a regression test for changed behavior, rerun checks and refresh the baseline and revision. Record only verified contracts and mark external assumptions unknown. Keep secrets, generated artifacts and raw payloads out of this guide.
