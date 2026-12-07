This section covers everything around the feature screens: the sign-in screen and its layout, the chrome of the authenticated shell (sidebar, topbar, breadcrumbs), company (tenant) switching, the app-config and permission loaders, the read-only profile screen and the error screens. None of these has a sidebar item of its own.

### Sign-in

**Login (`/login`)**

**Purpose:** Exchanges a username and password for a session and sends the user to the dashboard.

**How it works:**
- Files: route `routes/_auth/login.tsx`, page `features/auth/pages/login-page.tsx`, form hook `features/auth/hooks/use-login-form.ts`, schema `features/auth/schemas.ts` (`loginSchema`), API `features/auth/api/auth-api.ts` (`passwordLogin`, `logoutRequest`) and `features/auth/api/use-auth.ts` (`useLogin`, `useLogout`). No permission guard.
- Validation (`loginSchema`): `username` is trimmed, 3–50 characters, regex `^[A-Za-z0-9._-]+$` ("Only letters, numbers and . _ - are allowed"); `password` 1–200 characters ("Enter your password"); `remember` boolean. Defaults: empty strings and `remember` `false`.
- Browser autofill is suppressed: the form and the username field use `autoComplete="off"`, the password field uses `autoComplete="new-password"`. An eye button toggles the password between `password` and `text`.
- Submit calls POST `/sales-incharge-admin/auth/password-login` ({ `username`, `password` }). `remember` is not sent; it only decides how the session is stored.
- The login response has no user object, so `passwordLogin` builds a placeholder `AuthUser` from the username (`id`, `name` and `email` all equal to the username, `role` `admin`). `useLogin` then calls `setSession(user, token, refreshToken, { remember })`. `expires_in` is mapped to `expiresIn` but not used. The real name and phone come later from `GET /sales-incharge-admin/me` (see My Profile).
- On success the hook shows a success toast (always "Signed in successfully", since the session object carries no `message`) and navigates to `/dashboard` with `replace`.
- On failure no toast is shown. The error message (the server's `message`/`error`, or "Sign-in failed. Please check your credentials.") renders in a `role="alert"` box above the fields, and focus moves to the password field. The client does not branch on the error code.
- While the request is pending the button reads "Signing in…" and is disabled.

**Auth layout**

`AuthLayout` (`app/layouts/auth-layout.tsx`) is the component of the `_auth` pathless route. On `lg` screens and wider it is two columns: a brand panel (logo, the headline "Field sales, under one roof." and four static feature chips) over a theme-aware background (`media/auth/bg-auth-light.png` / `bg-auth-dark.png`), and the sign-in card that holds the `<Outlet />`. Below `lg` only the card is shown, with the logo inside it. Image paths go through `asset()` (`src/lib/asset.ts`), which prefixes `import.meta.env.BASE_URL`. A footer shows the current year, "Rajani Group" and a "Designed & Developed By" link to `https://www.xpertlab.com`.

### Authenticated shell

**Sidebar**

**Purpose:** Renders the navigation from `navGroups`, filtered by permission, as a collapsible rail on desktop and a slide-in drawer on smaller screens.

**How it works:**
- File `app/layouts/components/sidebar.tsx`. State comes from `useUiStore`: `sidebarCollapsed` (persisted), `sidebarMobileOpen` (not persisted), `toggleSidebar`, `setMobileSidebar`.
- Permission filter (`filterNavByPermission`): an item is dropped when it has a `permission` the user does not hold. A parent's children are filtered the same way, and the parent is dropped only when no child survives and it has no `to` of its own. Groups left with no items disappear. While the permission list is loading, `can()` returns `false`, so gated items appear once it arrives.
- Active highlight (`isActiveLeaf`): an item is active when the path equals its `to` or starts with `to/`, unless a deeper nav item also matches. This keeps `/sales-incharge` unlit on `/sales-incharge/hierarchy`, while a page with no nav entry of its own (`/sales-incharge/create`) still lights its parent. Items with `exact` match only the exact path. The router's own `active` class is cleared and the class is applied by hand.
- A parent item (one with `children`) is an expandable group. It starts open when one of its children is active and opens automatically when a child becomes active.
- Desktop (`(min-width: 1024px)`, tracked by a local `useMediaQuery`): the rail is in the page flow, `w-72` expanded and `w-16` collapsed. The toggle button in the brand row flips `sidebarCollapsed`. When collapsed, the logo and group titles are hidden, each item shows only its icon with the label as a hint, and parent groups are flattened into their child icons.
- Below 1024 px: the sidebar is a fixed `w-72` drawer, always expanded, with a blurred backdrop. The topbar's menu button opens it (`toggleMobileSidebar`); it closes on a backdrop click, on its X button, on any nav-link click and on every route change.

**Topbar**

**Purpose:** Shows the breadcrumbs, notification bell, company switcher and the profile menu.

**How it works:**
- File `app/layouts/components/topbar.tsx`. Sticky, 64 px high.
- Below `lg` it shows the menu button and a centred logo (`media/logos/logo-year-dark.webp`) instead of the breadcrumbs.
- Right side, in order: `NotificationBell` (Notifications section), `CompanySwitcher` (below) and the profile menu.
- The profile menu trigger shows the name and a second line. Name: `displayName` from `useMyProfile()` (`GET /sales-incharge-admin/me`), else the auth store's `user.name` (the username after login), else "User". Second line: the profile phone with a leading `+91` removed, else the auth user's phone, else its `email`. The avatar uses `user.avatarUrl` from the auth store, which the login placeholder never sets, so it shows initials.
- Menu items: "My Profile" (navigates to `/profile`), a "Dark Mode" switch and "Sign out". The switch calls `toggleTheme` and stops the click from closing the menu. `ThemeProvider` toggles the `dark` class on `<html>` from `theme`.
- "Sign out" opens a destructive `ConfirmDialog` ("Sign out?"). Confirming runs `useLogout` and navigates to `/login` when it settles, whether or not the server call succeeded.

**Breadcrumbs**

`Breadcrumbs` (`app/layouts/components/breadcrumbs.tsx`) is rendered in the topbar on `lg` screens and wider. It always starts with "Home" (link to `/dashboard`) and adds one crumb per path segment. A crumb's label is `crumbLabel(path)` or, failing that, the segment with hyphens turned into spaces and words capitalised. A `create` segment reads "Update" when the URL carries a string `data` search param, because create pages also serve as edit pages. The last crumb is plain bold text. An intermediate crumb links to `crumbTarget(path)`; when that returns nothing it is shown as muted, non-clickable text.

### Company switching

An admin can belong to several companies. The server stores the selected company against the session, and every company-scoped request uses it. The client side is in `features/company`.

**Company list and selection API**

**How it works:**
- `useCompanies()` (`api/use-companies.ts`): GET `/sales-incharge-admin/me/companies` under `queryKeys.company.list()` with `staleTime` 5 min. Response { `companies`: [{ `id`, `name`, `code`? }], `selected_company_id`, `requires_selection` } → `{ companies, selectedCompanyId, requiresSelection }`. Whenever `selectedCompanyId` is not null, it and the company's name are copied into `useCompanyStore`.
- `useSelectCompany()` (`api/use-select-company.ts`): POST `/sales-incharge-admin/me/company/select` ({ `company_id` }). The response body is ignored on purpose; `/me/companies` is refetched for the new state.
  - `onMutate`: cancels in-flight `company.list` queries, snapshots the cached list and the store, then optimistically sets `selectedCompanyId` (and `requiresSelection: false`) in the cache and the new id and name in `useCompanyStore`.
  - `onError`: restores the cache and the store and shows `toastMutationError(error, "Couldn't switch company.")`.
  - `onSuccess`: invalidates `queryKeys.company.all`, then every other query in the cache (predicate: first key segment is not `company`). This includes permissions, app config, `/me`, the notification inbox and all feature data. Active queries refetch at once; the rest refetch when next used. Cached data is not removed, so a screen keeps showing the old company's rows until its refetch returns.

**Company select gate**

**Purpose:** Blocks the app with a company picker when the session has no company selected.

**How it works:**
- File `components/company-select-gate.tsx`, mounted once by `DashboardLayout`. It shares the `/me/companies` cache with the switcher.
- It renders when `requiresSelection` is true or when `useCompanyPickerStore.forced` is true, and only once the company list has at least one entry.
- The `Dialog` cannot be dismissed: no close button, and `onOpenChange` does nothing. Each company is a button showing its initial, its name and, when present, "Code: `code`".
- Choosing is two steps: click a company to highlight it, then "Confirm" calls `useSelectCompany`. On success the `forced` flag is cleared. A failed switch shows the error message under the list as well as the hook's toast.
- "Log out" runs `useLogout`, then clears `forced` and navigates to `/login`. Both buttons are disabled while either mutation is pending.

**Company switcher**

`CompanySwitcher` (`components/company-switcher.tsx`) is the topbar dropdown. While `/me/companies` is loading it shows a "Loading…" chip. On error it shows a red "Companies unavailable" chip with the error message as a hint. With no companies it renders nothing. Otherwise the chip shows the active company's name (or "Select company"), and the menu lists every company with a check on the active one. Clicking another company calls `useSelectCompany` straight away, with no confirmation. Clicking the active one does nothing. The items are disabled while a switch is pending.

**Forcing the picker from a screen (`hooks/use-company-picker.ts`)**

**How it works:**
- A company-scoped endpoint answers `403` with `error: "COMPANY_NOT_SELECTED"` (constant `COMPANY_NOT_SELECTED`) when the session has lost its company. `isCompanyNotSelected(error)` checks status 403 and that code.
- `useCompanyPickerStore` (Zustand, not persisted) holds `forced`, `requirePick()` and `clear()`.
- `useOpenCompanyPickerOnError(...errors)` calls `requirePick()` when any of the given errors is that 403. It is used by the Daily Reports and Daily Summary hooks and by the location-tracking `use-fleet-map` and `use-rep-trail`. Those pages render `Forbidden` only when `isForbiddenError(error) && !isCompanyNotSelected(error)`. The field-request detail error component calls `requirePick()` from its own "Select company" / "Switch company" buttons.

**Reacting to a switch inside a screen (`hooks/use-on-company-switch.ts`)**

`useOnCompanySwitch(handler)` runs `handler` when `useCompanyStore.selectedCompanyId` changes from one non-null id to another while the screen is mounted. A change from or to `null` (cold load, rehydrate, logout) is ignored. The handler is kept in a ref, so a new closure on each render does not fire it. Two wrappers build on it: `useRedirectOnCompanySwitch(to)` navigates to `to` with `replace`, and `useResetDataOnCompanySwitch()` navigates to `.` with an empty search (this drops `?data=`) and `replace`. Current users:

| Screen / hook | Hook used | What happens on a switch |
|---|---|---|
| `distributors-page.tsx` / `use-distributors-list.ts` | `useOnCompanySwitch` | Closes the view dialog and mapping row; clears pending delete/approve/reject and the reject reason; resets filters |
| `retailers-page.tsx` / `use-retailers-list.ts` | `useOnCompanySwitch` | Closes the view dialog and beat target; clears pending delete/approve/reject; resets filters |
| `sales-incharge-page.tsx` / `use-sales-incharge-list.ts` | `useOnCompanySwitch` | Closes the view dialog; clears pending delete; resets filters |
| `use-beat-changes-list.ts`, `use-face-requests-list.ts`, `use-profile-edit-requests-list.ts`, `use-retailer-edit-requests-list.ts` | `useOnCompanySwitch` | Closes any open detail row and pending approve/reject (and face delete); clears the reason or review note; resets filters |
| `use-fleet-map.ts` | `useOnCompanySwitch` | Clears the focused rep; resets filters |
| `use-rep-trail.ts` | `useOnCompanySwitch` | Navigates to `/tracking/live` with an empty search, `replace` |
| `distributor-create-page.tsx` | `useRedirectOnCompanySwitch` | Goes to `/distributors` |
| `retailer-create-page.tsx` | `useRedirectOnCompanySwitch` | Goes to `/retailers` |
| `sales-incharge-create-page.tsx`, `beat-allocation-page.tsx` | `useRedirectOnCompanySwitch` | Goes to `/sales-incharge` |
| `live-day-page.tsx` | `useRedirectOnCompanySwitch` | Goes to the page's back target, else `/journey/live-map` |
| `live-map-page.tsx` | `useResetDataOnCompanySwitch` | Stays on the page and drops `?data=` |

### App config and permissions

**App config**

`useAppConfig()` (`features/config/api/use-app-config.ts`) loads GET `/sales-incharge-admin/config` under `queryKeys.config.app()` with `staleTime` and `gcTime` `Infinity`. `fetchAppConfig` requires `media_base_url` (string) and returns `{ mediaBaseUrl }`. Whenever the value is non-empty it is written to `useConfigStore`, which is persisted to localStorage as `sales-admin-config`, so `mediaUrl()` resolves on the first paint after a reload. The response has no other fields. A failed load leaves the stored value untouched and shows nothing.

**Permissions**

Beyond the shared permission rules, the client code adds the following:
- `useCan()` also returns `isLoading`. Every check returns `false` until the list has loaded. Callers that must not treat "not loaded" as "denied" check `isLoading` first (the notification click does).
- `<Can>` takes `permission` (one key), or `anyOf` with `mode` `every` (default) or `some`, and an optional `fallback` rendered when the check fails (default nothing).
- `requirePermission` reads the list with `queryClient.ensureQueryData` under the same `queryKeys.permissions.list()` key, so the first guarded navigation fetches it if the layout has not yet done so. With an array, holding any one key is enough. The thrown message is "You do not have permission to access this page."
- The permission list is fetched for the active company (per the API comment), and a company switch invalidates it with everything else, so menus and guards follow the new company.

### My Profile

**My Profile (`/profile`)**

**Purpose:** Shows the signed-in admin's own account details, read-only.

**How it works:**
- Files: route `routes/_authenticated/profile.tsx` (no permission guard), page `features/profile/pages/my-profile-page.tsx`, hook `features/profile/api/use-profile.ts` (`useMyProfile`), API `features/profile/api/profile-api.ts`, schema `features/profile/schemas.ts`. Opened from the topbar's "My Profile" menu item; the tab title is "My Profile" (from `extraTitles`), the page heading "View Profile".
- GET `/sales-incharge-admin/me` under `queryKeys.profile.me()`, `staleTime` 60 s. Response keys: `id`, `phone`, `display_name`, `email` (nullable), `status`, `created_at`, `date_of_joining` (nullable). `status` must be one of `active`, `invited`, `suspended`, `inactive`; any other value becomes `inactive` (`.catch('inactive')`). The topbar uses the same query.
- Header card: initials (first letter of the first two words of `displayName`, upper case), a status dot, the name, the phone, and a status pill coloured by status (green active, blue invited, amber suspended, grey inactive).
- Six tiles: Full Name, Mobile Number, Email, Status, Date Of Joining and Been Here For. Phone numbers drop a leading `+91`. An empty email shows "N/A". Date Of Joining is `dd MMM yyyy`, or "N/A" when null, or the raw value when it does not parse. Been Here For is computed from `created_at`: whole years when at least one ("2 years"), else whole months ("3 months"), else "Less than a month".
- Loading shows skeletons. An error shows the error message in a card. There are no edit actions.

### Error screens

All four live in `features/error/pages` and share the same look: a gradient title, an icon badge and a grid background.

| Component | Shown when | Title / text | Actions |
|---|---|---|---|
| `NotFound` | Router `defaultNotFoundComponent`: no route matches | Pill "Error 404", title "Page not found" | "Go back" (`router.history.back()`), "Back to dashboard" (`/dashboard`) |
| `Forbidden` | From `RouteError` when a `beforeLoad`/`loader` throws a 403 (`requirePermission`). List pages also render it directly when their list query fails with 403 (except `COMPANY_NOT_SELECTED`) | Title "Access denied", text asking the user to contact their administrator. `title` and `description` can be overridden by props | "Go back", "Back to dashboard" |
| `RouteError` | Router `defaultErrorComponent`, for any other route error | Pill "Something went wrong", title "Unexpected error", body `getApiErrorMessage(error)` | "Try again": `reset()` when the router passes one, else `router.invalidate()` |
| `OfflineScreen` | Rendered by `__root.tsx` while `useOnlineStatus()` (`src/hooks/use-online-status.ts`, `online`/`offline` window events, seeded from `navigator.onLine`) is false | Fixed full-screen overlay (`z-[100]`), pill "No internet connection", title "Connection lost" | "Retry": `window.location.reload()`. The overlay unmounts when the `online` event fires; the page is not reloaded |
