This section covers three things: the topbar bell, a server-backed inbox that every signed-in admin sees; Firebase Cloud Messaging pushes, shown as an in-app card when the tab is in front and as an OS notification when it is not; and the `/notifications` page, a console that runs entirely on mock data. A notification points at a field request through an `entity_type` / `entity_id` pair, and one table in `features/notifications/lib/notification-route.ts` turns that pair into a screen URL.

### Notification bell

**Notification bell (topbar)**

**Purpose:** Shows the unread count and opens a side panel with the admin's notification feed, where each request notification opens the request itself.

**How it works:**
- Files: `features/notifications/components/notification-bell.tsx` (`NotificationBell`), `components/notification-item.tsx` (`NotificationItem`), `hooks/use-notification-click.ts`, `api/use-inbox.ts`, `api/inbox-api.ts`, `schemas.ts`, `types/inbox.ts`. Mounted by the topbar for every signed-in admin. No permission key gates the bell or its four endpoints, and the feed is per user, not per company.
- Badge: `useUnreadCount()` → GET `/sales-incharge-admin/notifications/inbox/unread-count` → { `unread` }, key `queryKeys.notifications.inbox.unreadCount()`. It polls every 3000 ms (`UNREAD_POLL_MS`), but not while the tab is hidden (`refetchIntervalInBackground: false`), and also refetches on window focus. It uses `staleTime` 0 and `retry` 1. The badge is hidden at 0 and shows "99+" above 99.
- When the count changes from a previously known value, the hook invalidates `queryKeys.notifications.inbox.all` except the count itself (predicate: last key segment is not `unread-count`). The list is never polled; it refetches only when the count moves or the panel opens.
- Clicking the bell opens a right-edge `Sheet` titled "Notifications". The description reads "N unread — requests raised by your reps." or "You're all caught up." It has two tabs, All and Unread (Unread shows "(N)"), and a "Mark all read" button.
- List: `useInbox({ unread })`, an infinite query enabled only while the sheet is open, key `queryKeys.notifications.inbox.list({ unread })`, so each tab has its own cache entry. GET `/sales-incharge-admin/notifications/inbox` (`page`, `page_size`, `unread`). `page_size` is `INBOX_PAGE_SIZE` 20. `unread=true` is sent only on the Unread tab; the All tab omits it. `inbox-api.ts` can also send `sort_order`, but the bell never does. Rows arrive under `notifications`. `total`, `page`, `page_size` and `total_pages` are optional and default to the row count, the requested page and 1.
- Row parsing is lenient (`inboxNotificationSchema`): an unknown `type` becomes `info`, an unknown `priority` becomes `normal`, `entity_type` is any string, and `metadata` is kept as a raw object. Wire keys: `id`, `broadcast_id`, `title`, `body`, `type`, `priority`, `event`, `entity_type`, `entity_id`, `metadata`, `is_read`, `read_at`, `created_at`.
- Infinite scroll: the sheet body's scroll listener loads the next page when the bottom is within 150 px. The check also runs after each render that changes the row count, so a short first page still loads the next one. The footer row reads "Loading more…" while more pages exist, else "That's everything."
- States: four skeleton rows on first load. On error, "Couldn't load your notifications" with a "Try again" link (`refetch`). Empty: "Nothing unread" / "No notifications yet".
- Each row shows: an icon chosen by `entity_type` (`beat_change` Route, `profile_edit_request` UserRoundPen, `sales_incharge_face_request` ScanFace, `retailer_edit_request` SquarePen); a megaphone for a broadcast (`broadcast_id` set, no entity); otherwise the icon for its `type`. `type` (`info`, `success`, `warning`, `alert`) sets the icon colour only; `priority` is not displayed. Unread rows get a tinted background, a bold title and a dot. Each row also shows a relative time ("3 minutes ago" via `formatDistanceToNowStrict`) and an "Open" marker when the row has a route.
- Click (`useNotificationClick`):
  - Marks the row read if it is unread (optimistic, not awaited).
  - Looks up the route. With no route (a broadcast, or an unknown `entity_type`) it returns `false` and the sheet stays open.
  - Unless permissions are still loading, checks `can(route.permission)`. Without it, shows `toasterrormsg("You don't have permission to open this <label>.")` and the sheet stays open.
  - Otherwise navigates with `navigate({ href: target })` and closes the sheet. The token carries no `n`, because the click has already marked the row read.
- Mark one read (`useMarkNotificationRead`): PATCH `/sales-incharge-admin/notifications/inbox/{id}/read` (no body) → the updated row.
  - `onMutate` cancels inbox queries and snapshots them, then sets `isRead`/`readAt` on that id in every cached list page of both tabs. If the row was unread, it decrements the cached count (never below 0).
  - `onError` restores the snapshot silently. `onSettled` invalidates `inbox.all`.
- "Mark all read" (`useMarkAllNotificationsRead`): PATCH `/sales-incharge-admin/notifications/inbox/read-all` (no body) → { `updated` }. Disabled while pending or when the count is 0. On success it sets the cached count to 0 and invalidates `inbox.all`. A failure has no handler and shows nothing.
- `useNotificationCompanyHint(entityType, entityId)` searches the cached inbox pages for the matching row and returns its `metadata.company_ids` (empty when not cached). The field-request detail error component uses it to tell a 404 caused by the wrong active company ("This request belongs to <company>", with a "Switch company" button) from a request that really does not exist.

### Notification routing

`NOTIFICATION_ROUTE` maps a known `entity_type` to a detail screen, the permission checked before an in-app click navigates, and the label used in the denial toast. `notificationTarget(entityType, entityId, notificationId?)` returns `<base>?data=<token>`, where the token is `encryptParams({ id: entityId, n?: notificationId })`. It returns `null` (row not clickable, toast without "Open") when the type is unknown or `entityId` is null. The service worker cannot import this module, so `public/firebase-messaging-sw.js` keeps its own copy, which builds the legacy plain-id URL instead.

| `entity_type` | In-app target (bell, push card) | Permission checked on click | Label | Background-push click URL (service worker) |
|---|---|---|---|---|
| `beat_change` | `/requests/beat-changes/detail?data=…` | `beat-change:list` | beat change request | `/requests/beat-changes/<entity_id>?n=<id>` |
| `profile_edit_request` | `/requests/profile-edits/detail?data=…` | `profile-edit-request:list` | profile edit request | `/requests/profile-edits/<entity_id>?n=<id>` |
| `sales_incharge_face_request` | `/requests/face-requests/detail?data=…` | `sales-incharge-face-request:list` | face request | `/requests/face-requests/<entity_id>?n=<id>` |
| `retailer_edit_request` | `/requests/retailer-edits/detail?data=…` | `retailer-edit-request:list` | retailer edit request | `/requests/retailer-edits/<entity_id>?n=<id>` |
| `day_change` | none (not in `NOTIFICATION_ROUTE`; row not clickable) | none | none | `/requests/day-changes/<entity_id>?n=<id>` (no such route in `src/routes`, so it shows Not Found) |
| anything else, or no entity | none | none | none | `/dashboard` |

The service-worker URLs are prefixed with the worker's scope path, so they work under `VITE_APP_BASE_URL`. `?n=` is added only when the payload has `id`. The four `requests/*/$id.tsx` routes read `n` (a positive number) and redirect, with `replace`, to `detail?data=` carrying `{ id, n }`. Each detail page passes `n` to `useMarkReadOnArrival(notificationId)`, which fires `useMarkNotificationRead` once per id per mount and silently. Each detail route has its own `requirePermission` with the same key as the table, so an admin without it lands on the Forbidden screen.

### Push notifications (FCM)

**Push registration**

**Purpose:** Registers the browser for web push each time the authenticated shell mounts.

**How it works:**
- Files: `src/lib/firebase.ts`, `features/notifications/lib/messaging.ts`, `features/notifications/api/use-push-notifications.ts` (`useRegisterPushToken`), `features/notifications/api/fcm-api.ts`. Called from `usePushBootstrap()` in `app/layouts/dashboard-layout.tsx`, which runs `register.mutate()` once per mount of the shell, that is, on every page load inside it.
- `lib/firebase.ts` creates one Firebase app from `env.VITE_FIREBASE_CONFIG` (reusing an existing one under HMR). `getMessagingInstance()` resolves `null` unless `isFirebaseConfigured` (`apiKey`, `authDomain`, `projectId` and `appId` all set) and `isSupported()` are both true. The promise is memoised.
- `requestPushToken()` calls `Notification.requestPermission()` and returns `null` unless the result is `granted`. It then registers the service worker at `${import.meta.env.BASE_URL}firebase-messaging-sw.js` and calls `getToken` with `vapidKey: env.VITE_FIREBASE_VAPID_KEY` and that registration.
- With a token, and only when `env.VITE_USE_MOCK_API` is false, the hook calls POST `/sales-incharge-admin/fcm-token` ({ `token`, `platform`: `web` }). `SaveFcmTokenBody` also declares `device_id`, but it is never sent. `VITE_USE_MOCK_API` defaults to `'true'` in `config/env.ts`, so the token is saved only when the environment sets it to `false`.
- The mutation has no error handler. A failed registration or save shows nothing.

**Foreground push card**

**Purpose:** Shows a push that arrives while the app is in front as a toast card with an "Open" button, and refreshes the bell.

**How it works:**
- `useForegroundPush()` (`api/use-push-notifications.ts`) is mounted by `usePushBootstrap()`. It subscribes through `onForegroundMessage` (FCM `onMessage`) and unsubscribes on unmount.
- It reads `payload.data`: `entity_type`, `entity_id` (converted with `Number`), `id` or `notification_id`, `title`, `body`, `type`. Title and body come from `payload.notification` first, then `data`.
- Duplicates are dropped with a `Set` kept for the page's lifetime. The key is the notification id, or `<entity_type or "broadcast">:<entity_id>` when the payload has no id.
- Every new push invalidates `queryKeys.notifications.inbox.all`, so the badge and any open list refetch. A push with neither title nor body stops there, with no card.
- Otherwise `showPushToast` (`components/push-toast.tsx`) opens a `toast.custom` card for 8000 ms. The card has a tone-coloured rail and badge (`type`, unknown → `info`), the entity icon (megaphone when there is no `entity_type`), the title, the body, the logo `media/logos/logo-only.png`, a dismiss X and "Just now".
- "Open" appears only when `notificationTarget(entityType, entityId, notificationId)` returns a URL. That URL includes `n`, so the destination page marks the notification read. Clicking dismisses the card and navigates with `href`. Unlike the bell, the card makes no `useCan` check; the destination route's guard decides.

**Background push (service worker)**

**Purpose:** Shows OS notifications for pushes that arrive while no app tab is in front, and opens the right screen on click.

**How it works:**
- File `public/firebase-messaging-sw.js`. It loads the Firebase compat SDK `12.15.0` from `gstatic.com` with `importScripts`. Service workers cannot read Vite env, so the web config for project `rajani-group-dms` is written into the file and must be kept in step with `VITE_FIREBASE_CONFIG` by hand.
- A raw `push` listener only logs the payload.
- `onBackgroundMessage` builds the notification:
  - title: `notification.title`, else `data.title`, else "Rajani Group"; body: `notification.body`, else `data.body`;
  - `icon` and `badge`: `<scope path>/media/logos/logo-only.png`;
  - `tag` `notification-<data.id>` and `renotify` when `data.id` exists, so a redelivery replaces the earlier notification;
  - `requireInteraction` only when `data.priority` is `urgent`; `data` is the payload data.
- `notificationclick` closes the notification and builds the URL from the worker's own route table (above). It takes the first open window of the same origin, navigates it to the URL and focuses it (or only focuses it if `navigate` is unavailable). With no such window it calls `openWindow(url)`.

### Notifications console

**Notifications (`/notifications`)**

**Purpose:** A console for push notifications, sales alerts and greetings. It runs entirely on static mock data and calls no backend endpoint.

**How it works:**
- Files: route `routes/_authenticated/notifications.tsx` (no permission guard), page `features/notifications/pages/notifications-page.tsx`, hook `hooks/use-notifications-console.ts`, data `api/use-notifications.ts`, `components/greeting-card.tsx`. No sidebar item or in-app link leads here, and `extraTitles` has no entry, so the tab title is just "Sales Admin".
- `useNotifications()` (key `queryKeys.notifications.list()`) and `useGreetings()` (key `queryKeys.notifications.greetings()`) return hard-coded arrays (7 notifications, 6 greetings) through `mockDelay` (400 ms).
- Stat cards: "Sent Today" counts rows with `status` `sent` whose `sentOn` starts with the hard-coded date `2026-07-02`. "Scheduled" counts `status` `scheduled`. "Greetings This Month" counts greetings whose `date` starts with the hard-coded `2026-07`.
- "Compose" runs `useSendNotification`, a mock mutation with a fixed payload ({ title "Broadcast Notification", type `push` }). On success it shows the line "Notification sent to all recipients." and invalidates `queryKeys.notifications.all`. That prefix also matches the bell's inbox keys, so the inbox refetches too. The mock list does not change.
- Notifications tab: a client-side `DataTable` with columns Title, Type (badge: `push` default, `sales-alert` warning, `greeting` success), Message, Sent / Scheduled (the raw ISO string) and Status (`StatusBadge`), plus a manual refresh control that refetches both mock queries.
- Greetings tab: a grid of `GreetingCard`s (category icon, recipient, category badge, occasion, date), or the empty state "No upcoming greetings".
