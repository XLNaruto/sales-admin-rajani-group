Field Requests are the work queues for changes that sales incharges (and, for profile edits, distributors) raise from the mobile app. The admin only answers them: nothing on these screens creates a request, and the only write is the approve/reject PATCH (plus deleting a rep's live face on the face queue). There are four request types. Each has a queue (`index.tsx`), a single-request screen (`detail.tsx`, the notification deep-link target) and a legacy `$id.tsx` redirect, all under `src/routes/_authenticated/requests/`. The code lives in `src/features/field-requests/`, one sub-module per type plus shared `components/` and `lib/`.

### Shared request mechanics

The four types use the same queue, review and detail mechanics. This section describes them once. The units below each request type cover only what that type adds or changes.

- Routing: `requests/route.tsx` has no guard and renders an `Outlet`, so each child route calls `requirePermission` itself. The queue and its `detail` route use the same `:list` key, because reading one request needs the same grant as reading the queue. The barrel `features/field-requests/index.ts` re-exports the four sub-modules (`beat-changes`, `profile-edit-requests`, `face-requests`, `retailer-edit-requests`). Each sub-module has its own `api/`, `components/`, `hooks/`, `pages/`, `types/` and `schemas.ts`.
- Query keys: everything sits under `queryKeys.fieldRequests.all` (`['field-requests']`). Each type has a page key (for example `fieldRequests.beatChanges(filters)`), an infinite key (`…Infinite(filters)`) and a single-request key (`fieldRequests.beatChange(id)`, `profileEdit(id)`, `faceRequest(id)`, `retailerEdit(id)`). The single-request read runs with `retry: false`, because a `404` (another company, or deleted) is a real answer, not a network blip.
- List endpoints accept `page`, `page_size`, `status`, `sales_incharge_id` and `sort_order`, plus the type-specific params in the comparison table. The API returns `pending` when `status` is omitted. In each response schema, `total`, `page`, `page_size` and `total_pages` are optional. When missing, they fall back to the row count, `1`, the row count and `1`.
- Queue state lives in the sub-module's `hooks/use-*-list.ts`, and the page only renders it. Filters start at `INITIAL_FILTERS` with `status` `pending`, which is also what Reset restores. The first page size is 10, the page-size options are `[10, 25, 50]` plus "All", and the table has `maxHeight` `70vh`. Any filter or sort change goes back to page 1. Only the "Requested" column sorts: its arrow sends `sort_order` `asc` or `desc`, with no `sort_by`, and no `sort_order` is sent until the column is sorted. A paged `useQuery` (`keepPreviousData`) and a `useInfiniteQuery` are both declared, and `isAll` enables exactly one of them.
- Filter card: the shared `FilterBar`, with a refresh control that refetches whichever query is active and shows when it was last fetched. The Status facet has no "All" option, and its clear value is `pending`. The Sales Incharge facet uses `useSalesInchargeSelect()`: server-searched, infinite, 20 per page, active reps only, needing only `sales-incharge:lookup`. It is headed by "All Sales Incharges" (`'all'`). The chosen rep's name is kept in `salesInchargeName`, so the chip can show it even when the option is not in the loaded pages.
- `useOnCompanySwitch` clears every pinned dialog target and reason and resets the filters, because row ids and option ids belong to the old company.
- Table: `#` (running number across pages), Actions, type-specific columns, Status and Requested. Status is a `StatusBadge`. When the row has a rejection or review reason, the badge's `Hint` shows it; otherwise, when the row has been answered, it shows "Answered <time>". A `403` on the list renders `<Forbidden />` in place of the table. The empty state reads "Nothing to answer", "Try adjusting your filters." when filters are active, or an error line when the list failed.
- Answering: the approve and reject icons appear only when `can('<resource>:approve')` is true and the row is `pending`, and they are disabled while a review is in flight. Each answer opens its own `ConfirmDialog` with `keepOpenOnConfirm`. On reject, the confirm button stays disabled until the reason passes the type's rule. The call is PATCH `…/{id}/status`, and the confirm closes on success. Success and error toasts call sonner's `toast.success` / `toast.error` directly, and the error toasts show the server's message on any status, not only on a `409` (`toastApiError`, or the type's own error classifier).
- Detail dialog (profile, face and retailer queues): the eye icon opens a `Dialog` that re-reads the request by id. The row paints first, and the status badge waits for the re-read. Approve and Reject in the dialog footer appear only once the re-read confirms the request is `pending`. Choosing one closes the dialog before its confirm opens, so only one dialog is ever on screen.
- Detail screen (`…/detail?data=`): the token carries `{ id, n? }`. The route passes `id={Number(params.id)}` and `notificationId={params.n}`. `useMarkReadOnArrival(n)` marks the notification read once, the header has a back link to the queue, and the answer buttons sit under the record when `can(…:approve)` is true and the request is `pending`. In-app notification clicks build this URL through `notificationTarget()` (`features/notifications/lib/notification-route.ts`, `NOTIFICATION_ROUTE`).
- `RequestDetailError` (`components/request-detail-error.tsx`) explains why a detail screen failed to load. A `404` where the notification's `metadata.company_ids` (read from the cached inbox by `useNotificationCompanyHint(entityType, id)`) does not contain the selected company shows "This request belongs to <company>." and a "Switch company" button (`useCompanyPickerStore.requirePick`). A `403` with the company-not-selected code (`isCompanyNotSelected`) shows "No company selected" and "Select company". Any other `403` shows "You don't have permission to open this <label>". A plain `404` shows "This <label> no longer exists". Anything else shows the error message and "Try again" (`refetch`).
- `ReasonBox` (`components/reason-box.tsx`) is a textarea with an inline error and a `trimmed length / maxLength` counter (default `maxLength` 500). The face and retailer screens use it. Beat change and profile edit render their own textarea with `maxLength` 1000.

**Legacy redirects (`/requests/<type>/$id`)**

Each `$id.tsx` accepts `?n=` (kept only when it is a positive number). Its `beforeLoad` throws a `redirect` to the type's `detail` route with `data: encryptParams({ id, n })` and `replace: true`. These URLs exist because `public/firebase-messaging-sw.js` opens `/requests/<type>/<id>` for a click on a background push, and the service worker cannot encrypt params. The permission check runs on the `detail` route the redirect lands on.

**Comparison of the four request types**

| Axis | Beat Change | Profile Edit | Face | Retailer Edit |
|---|---|---|---|---|
| Queue / detail route | `/requests/beat-changes`, `…/detail` | `/requests/profile-edits`, `…/detail` | `/requests/face-requests`, `…/detail` | `/requests/retailer-edits`, `…/detail` |
| Permission keys | `beat-change:list`, `beat-change:approve` | `profile-edit-request:list`, `profile-edit-request:approve` | `sales-incharge-face-request:list`, `sales-incharge-face-request:approve`, `sales-incharge-face:delete` | `retailer-edit-request:list`, `retailer-edit-request:approve` |
| List endpoint, rows key | `/sales-incharge-admin/beat-changes`, `beat_changes` | `/sales-incharge-admin/profile-edit-requests`, `profile_edit_requests` | `/sales-incharge-admin/face-requests`, `face_requests` | `/sales-incharge-admin/retailer-edit-requests`, `retailer_edit_requests` |
| Extra list params | `from_date`, `to_date` (no search) | `search` | `type`, `search` | `search` (`retailer_id` is supported by the API function but not set by the UI) |
| GET by id response | `{ beat_change }` | the bare row, no envelope | the row plus `current_face` | `{ retailer_edit_request, current_retailer }` |
| Review body | { `status`: `approved` } or { `status`: `rejected`, `rejection_reason` } | { `status`, `reason`? } | { `status` } or { `status`: `rejected`, `reject_reason` } | { `status`, `reason`? } |
| Reason rule | Reject: required, non-empty | Reject: required; approve: optional note | Reject: 3–500 chars trimmed; no approve note | Reject: required, non-empty; approve: optional note; max 500 |
| Statuses | `pending`, `approved`, `rejected`, `cancelled` | `pending`, `approved`, `rejected` | `pending`, `approved`, `rejected` | `pending`, `approved`, `rejected` |
| Queue detail view | None (the row carries everything) | Dialog: requester, message, timestamps | Dialog: live face vs requested capture | Dialog: field-by-field diff |
| Approve blocked when | `dayLocked` | Never | Never (server codes may force a reject) | `current_retailer` is null |
| Review error handling | `toastApiError`; detail refetches on `409` | `toastApiError`; detail refetches on `409` | `classifyFaceReviewError` | `classifyRetailerEditReviewError` |
| Invalidated after review | On success: `fieldRequests.all`, `journey.all`, `notifications.inbox.all` | On success: `fieldRequests.all`, `notifications.inbox.all` | On settled: `fieldRequests.all`, `salesIncharge.all`, `notifications.inbox.all` | On settled: `fieldRequests.all`, `retailers.all`, `beats.all`, `notifications.inbox.all` |
| Notification `entityType` | `beat_change` | `profile_edit_request` | `sales_incharge_face_request` | `retailer_edit_request` |

## Beat Change Requests

**Beat Change Requests (`/requests/beat-changes`)**

**Purpose:** Lists the reps' requests to swap one beat for another on a planned journey day, and approves or rejects them.

**How it works:**
- Files: `beat-changes/pages/beat-changes-page.tsx`, state in `hooks/use-beat-changes-list.ts`, filters in `components/beat-change-toolbar.tsx`, hooks in `api/use-beat-changes.ts`, fetchers in `api/beat-change-api.ts`, date presets in the shared `lib/plan-date-window.ts`. Guard: `requirePermission(…, 'beat-change:list')`.
- List: GET `/sales-incharge-admin/beat-changes` (`page`, `page_size`, `status`, `sales_incharge_id`, `from_date`, `to_date`, `sort_order`). There is no search box, because the endpoint has no free-text search.
- Filters: Status (Pending, Approved, Rejected, Cancelled), Sales Incharge, and "Day being changed" (`window`). `from_date` / `to_date` bound the plan date being changed, not the date the request was raised. `planDateBounds(window)` computes them by string arithmetic on `yyyy-MM-dd`: `all` ("Any day") sends neither, `upcoming` ("Today onwards") sends `from_date` = today, `this-month` and `next-month` send the first and last day of that month, and `past` ("Past days") sends `to_date` = yesterday.
- Columns: `#`, Actions, Sales Incharge (`sales_incharge_name`, or "Removed sales incharge" when null), Day being changed (`EEE, dd MMM yyyy`, with a lock icon when `dayLocked`), Beat change (from chip → to chip, `Beat #<id>` when a name is null), Rep's reason (truncated, full text in a `Hint`), Status, Requested.
- The Actions column is left out entirely when the user lacks `beat-change:approve`. A non-pending row shows "—". A pending row whose `dayLocked` is true (a visit has landed on that day) shows a "Day locked" badge in place of the buttons, because the API would refuse the approval.
- Rows do not open anything. There is no detail dialog on this queue.
- Approve confirm: "<to beat> will take the place of <from beat> on <date>". The body is { `status`: `approved` }. On success, the toast reads "Beat change approved — <to beat> now runs on <dd-MM-yyyy>."
- Reject confirm: a required reason, `maxLength` 1000, with confirm disabled while the trimmed reason is empty. The body is { `status`: `rejected`, `rejection_reason` } (trimmed).
- The API re-checks every precondition when a request is approved (beat still allocated, day not locked) and returns `409` / `400` with the reason. `toastApiError` shows that message verbatim. The review response also carries `day_beat_ids` (mapped to `dayBeatIds`), which no screen reads.
- An approval rewrites the day's beat sequence, so the mutation also invalidates `queryKeys.journey.all`.

**Beat Change Request (`/requests/beat-changes/detail`)**

**Purpose:** Opens one beat change request by id from a notification and answers it.

**How it works:**
- Files: `beat-changes/pages/beat-change-detail-page.tsx`, with the read `useBeatChange(id)` → GET `/sales-incharge-admin/beat-changes/{id}` (response `{ beat_change }`). Guard: `beat-change:list`. Answer buttons: `can('beat-change:approve')`.
- The screen shows the rep and the plan date, the from → to beat chips, the rep's reason ("Why he is asking"), the Requested and Answered times, and "Your reason" when the request was rejected.
- When the request is pending and `dayLocked`, an amber notice says approving would be refused, and the Approve button is disabled. Reject stays available.
- The approve and reject dialogs, bodies and toasts are the same as on the queue. On a `409`, the screen also refetches the request.
- The page does not guard against a missing or invalid token id. `Number(undefined)` is `NaN`, which passes the `id != null` check, so the read is sent and its error is rendered by `RequestDetailError`.

## Profile Edit Requests

**Profile Edit Requests (`/requests/profile-edits`)**

**Purpose:** Lists free-text requests from sales incharges and distributors to correct their own records, and records the admin's answer.

**How it works:**
- Files: `profile-edit-requests/pages/profile-edit-requests-page.tsx`, state in `hooks/use-profile-edit-requests-list.ts`, `components/profile-edit-request-toolbar.tsx`, `components/profile-edit-request-detail-dialog.tsx`, `components/profile-edit-requester.tsx`, and `api/use-profile-edit-requests.ts` / `api/profile-edit-request-api.ts`. Guard: `profile-edit-request:list`.
- List: GET `/sales-incharge-admin/profile-edit-requests` (`page`, `page_size`, `status`, `sales_incharge_id`, `search`, `sort_order`). The search placeholder reads "Search by name, phone or employee code…".
- Requester: `requester_type` is `sales_incharge` or `distributor`, and older payloads without it default to `sales_incharge`. The schema picks `sales_incharge_*` / `employee_code` or `distributor_*` / `distributor_code` into `requesterId`, `requesterName`, `requesterPhone` and `requesterCode`. `ProfileEditRequester` shows the name (or "Removed <type>"), the type label, the code and the phone, with a store icon for distributors.
- Columns: `#`, Actions (view, plus approve/reject on pending rows with `profile-edit-request:approve`), Requested By, What they asked for (`message`, truncated, full text in a `Hint`), Status, Requested.
- Detail dialog: GET `/sales-incharge-admin/profile-edit-requests/{id}`, parsed as a bare row (no envelope). It shows the requester, the message, the Requested and Answered times, and "Your note" (`review_reason`).
- Approving does not change any record. The request text is free prose, so approval only records that the admin will make the correction (through the Sales Incharge Master), and it frees the requester to raise their next request.
- Approve confirm: an optional note ("Note back to the requester"). Reject confirm: a required reason with confirm disabled while empty. Both textareas have `maxLength` 1000 and share one `reviewNote` state. Body: { `status`, `reason` }, where `reason` is trimmed and left out when empty.
- Toasts: "Request approved — now make the correction on their record." and "Request rejected — the requester can read your reason in the app."

**Profile Edit Request (`/requests/profile-edits/detail`)**

**Purpose:** Opens one profile edit request by id from a notification and answers it.

**How it works:**
- File: `profile-edit-requests/pages/profile-edit-request-detail-page.tsx`, with the read `useProfileEditRequest(id)`. Guard: `profile-edit-request:list`. Answer buttons: `can('profile-edit-request:approve')`.
- It shows the same content as the queue's detail dialog. The approve note (`approveNote`) and the reject reason (`rejectReason`) are separate states here, each in a textarea with `maxLength` 1000. On a `409`, the screen refetches the request.
- Like Beat Change, the page does not guard against a `NaN` id from a missing token.

## Face Requests

**Face Requests (`/requests/face-requests`)**

**Purpose:** Lists the reps' face registrations (`add`) and re-captures (`edit`), compares each with the live face, and approves or rejects it. It can also delete a rep's live face.

**How it works:**
- Files: `face-requests/pages/face-requests-page.tsx`, state in `hooks/use-face-requests-list.ts`, `components/face-request-toolbar.tsx`, `components/face-request-detail-dialog.tsx` (which also exports `FaceRequestComparison`), `components/face-image-strip.tsx`, `components/face-request-requester.tsx`, error rules in `lib/review-error.ts`, and `api/use-face-requests.ts` / `api/face-request-api.ts`. Guard: `sales-incharge-face-request:list`.
- List: GET `/sales-incharge-admin/face-requests` (`page`, `page_size`, `status`, `type`, `sales_incharge_id`, `search`, `sort_order`). There is an extra Type facet (All Types, New registration `add`, Re-capture `edit`), and `type` is omitted for "All". The sort column is `createdAt`.
- Image buckets `images` and `secondary_images` have three states on an `edit`: `null` means the bucket was not re-sent (the live images stay), `[]` means clear it, and a list holds the new keys. The Images column reads "Primary <n> · Secondary <n>", where `bucketLabel` prints `unchanged` for `null` and `cleared` for `[]` on an edit, and `0` for both on an add.
- Columns: `#`, Actions (the "Compare faces" eye, plus approve/reject on pending rows with `sales-incharge-face-request:approve`), Sales Incharge (name, `employee_code`, phone), Type badge, Images, Device (`device` + `model`, then `os` · `app <app_version>`), Status, Requested (`created_at`).
- Detail dialog: GET `/sales-incharge-admin/face-requests/{id}` returns the row plus `current_face`. `FaceRequestComparison` puts the live face next to the requested capture, one row per bucket (Primary capture from `pose_images`, Secondary capture from `secondary_images`), with each side's device line. The live device prefers the `updated_*` fields when any is set. Requested buckets read "Not re-captured — current images stay" (`null` on an edit) or "Will be cleared on approval" (`[]` on an edit, shown as a warning). Thumbnails come from `mediaUrl(key)` and open the lightbox.
- Approve confirm: "This registers the face for …" on an `add`, or "This replaces the live face of …" on an `edit`. The body is { `status`: `approved` }, with no note.
- Reject: the reason must be 3–500 characters after trimming (`rejectReasonError`, `REJECT_REASON_MIN` / `REJECT_REASON_MAX`), and the textarea has `maxLength` 500 with a counter. The client error appears only once something is typed. The body is { `status`: `rejected`, `reject_reason` } (trimmed).
- `classifyFaceReviewError` branches on the `error` code. `SALES_INCHARGE_FACE_REQUEST_NOT_PENDING` (or any `409` without a code) is "already answered" and `SALES_INCHARGE_FACE_REQUEST_NOT_FOUND` is "gone": both toast and close the dialogs. `SALES_INCHARGE_FACE_NOT_FOUND` and `SALES_INCHARGE_FACE_ALREADY_REGISTERED` mean the request must be rejected: they toast, close the approve dialog and open the reject dialog. `VALIDATION_ERROR` puts the server message under the reason box. Anything else toasts and leaves the dialog open.
- Delete current face: shown in the dialog footer when the user has `can('sales-incharge-face:delete')`, the re-read returned a `current_face`, and the request is not pending. A destructive confirm sends DELETE `/sales-incharge-admin/sales-incharges/{salesInchargeId}/face` (the rep's id, not the face id). The success toast reads "Face deleted — <name> can now register a new one." and the dialogs close.
- `classifyFaceDeleteError`: `SALES_INCHARGE_FACE_REQUEST_PENDING` (or `409`) names the blocking request from `details.face_request_id` when present. `SALES_INCHARGE_FACE_NOT_FOUND` and `SALES_INCHARGE_NOT_FOUND` mean "gone". Those two kinds close the confirm; any other error leaves it open for a retry. Delete invalidates `fieldRequests.all` and `salesIncharge.all` on settle.

**Face Request (`/requests/face-requests/detail`)**

**Purpose:** Opens one face request by id from a notification, shows the face comparison, and answers it.

**How it works:**
- File: `face-requests/pages/face-request-detail-page.tsx`. It reads with `useFaceRequest(Number.isFinite(id) ? id : null)`, so a missing token id sends no request and renders `RequestDetailError`. Guard: `sales-incharge-face-request:list`. Answer buttons: `can('sales-incharge-face-request:approve')`.
- It shows the requester, the type and status badges, the Requested and Answered times, the Reject reason, and the same `FaceRequestComparison` as the dialog.
- Reject uses `ReasonBox` (`maxLength` `REJECT_REASON_MAX`). Errors go through `classifyFaceReviewError`. On "already answered" or "gone", the screen also refetches the request.
- This screen has no "Delete current face" action. Deleting is only offered from the queue's dialog.

## Retailer Edit Requests

**Retailer Edit Requests (`/requests/retailer-edits`)**

**Purpose:** Lists the changes reps propose to approved outlets, shows a field-by-field diff against the outlet as it is now, and approves (applies) or rejects them.

**How it works:**
- Files: `retailer-edit-requests/pages/retailer-edit-requests-page.tsx`, state in `hooks/use-retailer-edit-requests-list.ts`, `components/retailer-edit-request-toolbar.tsx`, `components/retailer-edit-request-detail-dialog.tsx` (which also exports `RetailerEditComparison`), `components/retailer-edit-cells.tsx`, `hooks/use-retailer-edit-names.ts`, `lib/retailer-edit-diff.ts`, `lib/review-error.ts`, and `api/use-retailer-edit-requests.ts` / `api/retailer-edit-request-api.ts`. Guard: `retailer-edit-request:list`.
- List: GET `/sales-incharge-admin/retailer-edit-requests` (`page`, `page_size`, `status`, `sales_incharge_id`, `search`, `sort_order`). The search placeholder reads "Search by shop, retailer code, rep name, phone or employee code…". The sort column is `createdAt`.
- A row's `shop_name` / `retailer_code` are the outlet's current values. `payload` holds the proposed outlet fields: `shop_name`, `owners` [{ `name`, `mobile`, `alternate_mobile`, `birth_date`, `marriage_anniversary` }], `address_line`, `address`, `formatted_address`, `landmark`, `market`, `state_id`, `zone_id`, `district_id`, `taluka_id`, `city_id`, `pincode`, `latitude` / `longitude` (string or number, normalised to string), `outlet_type_id`, `beat_id` and `shop_photo_path`. The payload is a full replace: a field the rep left empty is cleared on approval. `beat_id` is the one exception: when the key is missing the beat stays, `null` unassigns it, and an id moves the outlet.
- Columns: `#`, Actions ("Compare changes" eye, plus approve/reject on pending rows with `retailer-edit-request:approve`), Outlet (current shop name or `Outlet #<retailerId>`, code, and "→ <new name>" when the trimmed `payload.shopName` differs), Sales Incharge, Status, Requested.
- Detail dialog: GET `/sales-incharge-admin/retailer-edit-requests/{id}` returns `{ retailer_edit_request, current_retailer }`, and `current_retailer` is null when the outlet has been deleted. The dialog shows the outlet, Requested by, the Requested and Answered times, and "Reject reason" or "Review note".
- `buildRetailerEditDiff(current, proposed, names)` builds one row per field: Shop name, Outlet type, Address line, Address, Formatted address, Landmark, Market, Pincode, Location (lat, lng), State, Zone, District, Taluka, City, Beat. Values are trimmed, and blank values become null. Geography shows as `#<id>`, because the read carries ids only. Outlet type and beat names come from `useRetailerEditNames`: `useOutletTypes()` from master-management, and `useBeat(id)` from beat-creation for the current and proposed beat. Any id that cannot be resolved falls back to `#<id>`. A Beat row with no key sent reads "Not sent — stays as it is", and a `null` beat with a current one reads "Will be unassigned". Rows that are empty on both sides are dropped.
- Owners and Shop photo are side-by-side blocks marked "Changed" when they differ (`ownersChanged` compares every owner field, in order). Changed rows are highlighted, and a cleared value reads "Cleared". `countChanges` adds owners and photo to the changed-row count for the summary line "N fields would change…". The summary reads "…approving changes nothing" when the count is 0, and "This outlet has since been deleted…" when there is no current outlet.
- Approve appears only when `current_retailer` is present. The confirm warns that the full owner list is replaced and empty fields are cleared, and it takes an optional "Note (optional)" in a `ReasonBox`. Reject requires a non-empty reason in a `ReasonBox`. Both use `REVIEW_REASON_MAX` (500). Body: { `status`, `reason` }, where `reason` is trimmed and left out when empty.
- `classifyRetailerEditReviewError`: `RETAILER_EDIT_REQUEST_NOT_PENDING` (or any `409`) means "already answered" and `RETAILER_EDIT_REQUEST_NOT_FOUND` means "gone"; both toast and close. `RETAILER_NOT_FOUND`, `BEAT_NOT_FOUND` and `OUTLET_TYPE_NOT_FOUND` mean the request must be rejected: they switch to the reject dialog. `VALIDATION_ERROR` or any other `400` puts the message under the active reason box. Anything else toasts.
- An approval rewrites the outlet and its beat membership, so the mutation also invalidates `retailers.all` and `beats.all`.

**Retailer Edit Request (`/requests/retailer-edits/detail`)**

**Purpose:** Opens one retailer edit request by id from a notification, shows the diff, and answers it.

**How it works:**
- File: `retailer-edit-requests/pages/retailer-edit-request-detail-page.tsx`. It reads with `useRetailerEditRequest(Number.isFinite(id) ? id : null)` and shows `RequestDetailError` for a failed read or a missing id. Guard: `retailer-edit-request:list`. Answer buttons: `can('retailer-edit-request:approve')`.
- It shows the outlet, Requested by, the timestamps, the review note, and the same `RetailerEditComparison` as the dialog. Approve is hidden when `currentRetailer` is null, so a deleted outlet's request can only be rejected.
- The dialogs, bodies and error handling are the same as on the queue. On "already answered" or "gone", the screen also refetches the request.
