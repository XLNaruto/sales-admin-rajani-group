A sales incharge is a field rep who uses the mobile app. This section manages the rep master (list, create/edit form, status, delete, read-only detail), the beats allocated to each rep, and an org-structure hierarchy screen that is still routed but has no sidebar item. All three screens live in `src/features/sales-incharge` and share its `index.ts`. `src/routes/_authenticated/sales-incharge/route.tsx` is a bare `Outlet` with no permission check, because each child route guards itself.

## Sales Incharge

**Sales Incharge (`/sales-incharge`)**

**Purpose:** Lists the sales incharges of the active company with search, a status filter and server-side sorting, and gives each row its edit, view, GPS trail, beat allocation, delete and status actions.

**How it works:**
- Files: `features/sales-incharge/pages/sales-incharge-page.tsx`, `hooks/use-sales-incharge-list.ts`, `components/salesman-toolbar.tsx`, `components/sales-incharge-detail-dialog.tsx`, `api/use-sales-incharge.ts`, `api/sales-incharge-api.ts`. Route guard: `requirePermission(…, 'sales-incharge:list')`.
- List: GET `/sales-incharge-admin/sales-incharges` (`page`, `page_size`, `search`, `status`, `sort_by`, `sort_order`), rows under `sales_incharges`. The API function also accepts `id` and `reports_to`, but this screen never sends them. Query keys: `queryKeys.salesIncharge.list(params)`, and `queryKeys.salesIncharge.listInfinite(params)` when "All" is chosen. Both use `placeholderData: keepPreviousData`.
- Paging is server-side, with a default page size of 5 and options `5`, `10`, `25`, `50` (plus "All"). Changing the search, the status filter or the sort returns to page 1. Sortable columns map to `sort_by` through `SORT_BY_COLUMN`: Sales Incharge → `display_name`, Employee Code → `employee_code`, Designation → `designation_id`, Date Of Joining → `date_of_joining`. `sort_order` is `asc` or `desc`. Email and Status are not sortable.
- Toolbar (`SalesmanToolbar` on the shared `FilterBar`): a search box ("Search by name or phone…") and a Status facet with All Status (`all`, sends no `status`), Active and Inactive. A refresh control shows how long ago the rows were fetched. The row schema also accepts the statuses `invited` and `suspended` (an unknown value falls back to `inactive`), but the filter cannot select them.
- Columns: #, Actions, Sales Incharge (photo from `profile_photo_path` through `mediaUrl`, name, phone), Status, Email, Employee Code, Designation (`designation_name`, else the legacy `designation`), Date Of Joining (`dd-MM-yyyy`). An empty value shows `N/A`.
- Row actions and their gates:
  - Edit (`useCan` `sales-incharge:update`) opens `/sales-incharge/create?data=` with `{ id }`.
  - View details (no permission check) opens `SalesInchargeDetailDialog`.
  - GPS trail (`sales-incharge-location:read`) opens `/tracking/trail?data=` with `{ id: String(id), date: today as yyyy-MM-dd }`. The key and the date format are written inline, so this feature does not import the location-tracking feature.
  - Beat allocation (`beat:allocate`) opens `/sales-incharge/beat-allocation?data=` with `{ id }`.
  - Delete (`sales-incharge:delete`) opens a destructive `ConfirmDialog`.
- Status switch: PATCH `/sales-incharge-admin/sales-incharges/{id}/status` ({ `status` }). It switches between `active` and `inactive`, so any row that is not `active` becomes `active`. The switch is disabled without `sales-incharge:update` and while a status change is in flight. On success it invalidates `queryKeys.salesIncharge.all` and the record's `detail` key and shows the toast "Status updated".
- Delete: DELETE `/sales-incharge-admin/sales-incharges/{id}`. Errors go through `toastMutationError` with the title "Can't remove <name>", so a 409 shows the server's reason (for example, the rep still owns beats).
- Header: the "Create Sales" button and the `DraftsButton` (`formKey` `sales-incharge:create`) appear only with `sales-incharge:create`. Opening a draft navigates to `/sales-incharge/create?data=` with `{ draftId }`.
- A 403 on the list renders `Forbidden` in place of the table. When the active company changes, the screen closes the detail dialog, clears a pending delete and resets the filters (`useOnCompanySwitch`).
- The screen has no face-reset action. `endpoints.SALES_INCHARGE.FACE` (DELETE `/sales-incharge-admin/sales-incharges/{id}/face`) is called only from the Face Requests feature (`features/field-requests/face-requests/api/face-request-api.ts`).

**Sales Incharge Details (dialog)**

**Purpose:** Shows one sales incharge's full record, read-only, from the list's View action.

**How it works:**
- File `features/sales-incharge/components/sales-incharge-detail-dialog.tsx`. Data comes from GET `/sales-incharge-admin/sales-incharges/{id}` through `useSalesInchargeDetail` (key `queryKeys.salesIncharge.detailView(id)`), mapped by `fetchSalesInchargeDetail`, which resolves photo paths with `mediaUrl`.
- Layout: a header with the profile photo (opens the lightbox through `PreviewTrigger`), the name, a status badge and a designation badge, followed by four sections. Employment shows Employee Code, Date Of Joining and Date Of Exit. Contact shows Mobile, Alternate Mobile, Email, Address, Date Of Birth and Marriage Anniversary. Bank shows Account Name, Account Number, IFSC and Bank Name. Documents shows the Aadhar Number and the front and back photos, which share one lightbox gallery.
- A load error shows the error's message inside the dialog.

**Create / Edit Sales Incharge (`/sales-incharge/create`)**

**Purpose:** Creates a sales incharge, or edits one when `?data=` carries an `id`, and resumes local drafts when it carries a `draftId`.

**How it works:**
- Files: `features/sales-incharge/pages/sales-incharge-create-page.tsx`, `hooks/use-sales-incharge-form.ts`, `lib/incharge-form.ts` (schema `salesInchargeSchema`, defaults `salesInchargeDefaults`), `components/form-fields.tsx` (`Field`, `DatePicker`, `AvatarUpload`, `FileDropzoneField`, `MultiSelect`), `hooks/use-designation-select.ts`, and `useProductDivisions` from `features/product-divisions`. Route guard: `requirePermission(…, ['sales-incharge:create', 'sales-incharge:update'])`. Either key is enough, because the route serves both create and edit.
- Mode: `decryptParams` reads `{ id?, draftId? }`. An `id` means edit mode. A `draftId` means a create that resumes that draft. If neither is present, or the token is invalid, the screen opens a blank create. The form uses `mode: 'onTouched'`.
- Edit load: GET `/sales-incharge-admin/sales-incharges/{id}` (`useSalesIncharge`, key `queryKeys.salesIncharge.detail(id)`). `fetchSalesIncharge` returns:
  - `values`, used to seed the form;
  - `existing`, the saved `profile_photo_path`, `aadhar_front_photo_path` and `aadhar_back_photo_path`;
  - `preserved`, the server-side fields the form never edits: `status`, `employee_code`, `designation_id`, `reports_to` and `territory`;
  - `designationName`.
  While the record loads, or while a draft is being restored, the page shows a placeholder. A load error shows the HTTP status and the API message.
- Form drafts are kept in create mode only (`useFormDraft`, `formKey` `sales-incharge:create`, file fields `profilePhoto`, `aadharFront` and `aadharBack`). Drafts are saved from the `<form>`'s `onBlur`. A new draft's id is written into the URL with `replace: true`. `migrate` gives drafts that predate divisions an empty `divisionIds`. The header's `DraftsButton` switches between drafts, and "new" resets the form and drops `data` from the URL.
- Product Divisions (multi-select): options come from `useProductDivisions` (key `queryKeys.productDivisions.list()`, `staleTime` 5 min). `fetchAllProductDivisions` loads every page of GET `/sales-incharge-admin/product-divisions` (`page`, `page_size` 100) up to 50 pages and sends no `company_id` filter, so it returns the divisions of every company plus the global ones. Search filters the options on the client. The full selection is sent as `division_ids` on every save. The backend derives the rep's companies from the divisions. The form sends no `company_id`, and the detail schema normalises the returned `company_id` (a number or an array) to an array.
- Designation (single select, optional): options come from GET `/sales-incharge-admin/designations` (`page`, `page_size` 20, `search`, `sort_by` `name`) through `useDesignationsInfinite` (key `queryKeys.salesIncharge.designations({ search, infinite: true })`, `staleTime` 5 min). The search term is debounced by 300 ms and sent to the server, and the next page loads when the list is scrolled to its end. In edit mode the saved designation is added to the options from `designationName`, so it shows before its page has loaded.
- Date pickers:
  - Date Of Birth: years 1950 to the current year, latest date today minus 18 years.
  - Marriage Anniversary: from the birth date to today.
  - Date Of Joining: from the birth date, years 2000 to next year.
  - Date Of Exit: from the birth date, years 2000 to the current year plus 5.
- Uploads: Profile Photo uses `AvatarUpload` (JPG, JPEG or PNG). The Aadhaar front and back use `FileDropzoneField` (`accept` `image/*`, `maxSizeMB` 5). In edit mode the saved image is shown, and removing it clears its saved path, so the update sends `null` for it.

| Field (form key) | Label | Zod rule | Wire key |
|---|---|---|---|
| `name` | Name Of Sales Incharge | required, `min(2)` "Enter the name" | `display_name` |
| `divisionIds` | Product Divisions | `string[]`, `min(1)` "Select at least one product division" | `division_ids` (integers) |
| `designation` | Designation | optional string (designation id) | `designation_id` |
| `dateOfBirth` | Date Of Birth | required, `min(1)` "Select date of birth" | `birth_date` |
| `marriageAnniversary` | Marriage Anniversary Date | optional; must be after `dateOfBirth` | `marriage_anniversary` |
| `mobile` | Mobile Number | `^\d{10}$` "Enter a valid 10-digit number" (`maxLength` 10) | `phone` |
| `alternateMobile` | Alternate Mobile Number | optional, or `^\d{10}$`; must differ from `mobile` | `alternate_phone` |
| `email` | Email Id | required, `.email()` "Enter a valid email" | `email` |
| `dateOfJoining` | Date Of Joining | required, `min(1)` "Select date of joining"; must be after `dateOfBirth` | `date_of_joining` |
| `dateOfExit` | Date Of Exit | optional; `>= dateOfJoining` and after `dateOfBirth` | `date_of_exit` |
| `address` | Address | required, `min(2)` "Enter the address" | `address` |
| `profilePhoto` | Profile Photo | optional `File` | `profile_photo_path` (storage key) |
| `bankAccountName` | Account Holder Name | required, `min(2)` | `bank_account_name` |
| `bankAccountNumber` | Account Number | `^\d{9,18}$` "Enter a valid account number" | `bank_account_number` |
| `bankIfsc` | IFSC Code | upper-cased value must match `^[A-Z]{4}0[A-Z0-9]{6}$` | `bank_ifsc` (sent upper case) |
| `bankName` | Bank Name | required, `min(2)` | `bank_name` |
| `aadharNumber` | Aadhaar Number | `^\d{12}$` "Enter a valid 12-digit Aadhaar number" (`maxLength` 12) | `aadhar_number` |
| `aadharFront` | Aadhaar Card — Front | optional `File` | `aadhar_front_photo_path` |
| `aadharBack` | Aadhaar Card — Back | optional `File` | `aadhar_back_photo_path` |

The cross-field rules are object-level `.refine`s. Each one reports its error on the later field: exit before joining ("Exit date must be after the joining date"), alternate mobile equal to mobile, anniversary not after birth, joining not after birth, exit not after birth. Dates are compared as `yyyy-MM-dd` strings.

- Uploads before save: `uploadDocuments` makes one POST `/sales-incharge-admin/sales-incharges/documents/presign` ({ `files`: [{ `doc_type`, `filename`, `content_type` }] }) for the newly picked files only. `doc_type` is `profile`, `aadhar_front` or `aadhar_back`. Each returned slot is matched back to its file by `doc_type` and `filename`, and the file is PUT to the slot's `upload_url`. This feature has its own `putToStorage` rather than `uploadFiles`. A missing slot throws "No upload URL returned for <file>".
- Save body (`buildScalarBody` plus the three photo paths). Text fields go through `str()`, which trims them and turns a blank into `null`. Keys:
  - identity and contact: `phone`, `display_name`, `email`, `status`, `employee_code`;
  - assignment: `division_ids`, `designation_id`, `reports_to`, `territory`;
  - dates: `date_of_joining`, `birth_date`, `marriage_anniversary`, `date_of_exit`;
  - other details: `address`, `alternate_phone`;
  - bank: `bank_account_name`, `bank_account_number`, `bank_ifsc`, `bank_name`;
  - Aadhaar: `aadhar_number`;
  - photos: `profile_photo_path`, `aadhar_front_photo_path`, `aadhar_back_photo_path`.
- Create: POST `/sales-incharge-admin/sales-incharges`. `status` is `inactive` when a Date Of Exit is set and `active` otherwise. `employee_code`, `reports_to` and `territory` are `null`. Each photo path is the new key or `null`.
- Update: PATCH `/sales-incharge-admin/sales-incharges/{id}`. `status`, `employee_code`, `reports_to` and `territory` are sent back unchanged from `preserved`. `designation_id` is the selected id, or the preserved one when the field is blank. Each photo path is the new key, otherwise the kept existing path, otherwise `null`. On success it invalidates `queryKeys.salesIncharge.all` and the record's `detail` key.
- Success: the screen clears the draft, shows the toast "<name> added to the sales team" or "<name> updated", and navigates to `/sales-incharge`.
- Errors:
  - `PRODUCT_DIVISION_NOT_FOUND` (`missingDivisionIds` reads `details.division_ids`): the deleted divisions are removed from the selection, `queryKeys.productDivisions.all` is invalidated, and the field shows "A selected product division no longer exists. Please pick again." No toast is shown.
  - A `VALIDATION_ERROR` with no division selected also sets the divisions field error.
  - Every other error goes through `toastMutationError`. A 409, for example `SALES_INCHARGE_EMAIL_TAKEN`, shows the server's text.
- When the active company changes, `useRedirectOnCompanySwitch('/sales-incharge')` returns to the list.

### Hierarchy

**Sales Incharge Hierarchy (`/sales-incharge/hierarchy`)**

**Purpose:** Shows the organisation's designation structure from National down to City as a pannable org chart and adds, edits and removes nodes beneath the root.

**How it works:**
- The route exists, but it has no sidebar item: its entry in the Sales Incharge group of `src/config/navigation.ts` is commented out. It is reachable only by typing the URL.
- Files: `features/sales-incharge/pages/sales-incharge-hierarchy-page.tsx`, `hooks/use-sales-incharge-hierarchy.ts`, `api/hierarchy-api.ts`, `api/use-hierarchy.ts`, `lib/hierarchy.ts`, `components/hierarchy-tree.tsx`, `components/pan-canvas.tsx`. Route guard: `requirePermission(…, 'hierarchy:list')`. The route `loader` calls `queryClient.ensureQueryData(hierarchyTreeQueryOptions())`, so the tree is already loaded when the page renders. No button on the screen has its own permission check.
- Tree: GET `/sales-incharge-admin/hierarchy` returns `{ items }`, a flat list of rows. `buildTree` assembles them by `parent_id` (key `queryKeys.hierarchy.tree()`):
  - `itemLevel` sets a row's level from the deepest geography id that is set: `city_id` → City, `district_id` → District, `zone_id` → Zone, `state_id` → State, none → National. An id of `0` or `''` counts as unset.
  - City nodes are staffed by `sales_incharge_id` (assignee role `sales-incharge`). Higher levels are staffed by `sales_incharge_admin_id`.
  - The first row with no parent it can resolve becomes the root. An empty list renders the message "The hierarchy root is created from the Super Admin panel…".
- Levels (`HIERARCHY_LEVELS`): `National`, `State`, `Zone`, `District`, `City`. Every node except a City node has an "Add sub-level" button. The root has no Edit or Remove button.
- Add/edit dialog fields:
  - Level: chosen only when adding, and limited to levels deeper than the parent's. Changing it clears the geography and the assignee.
  - Designation: the same server-searched designations dropdown as the form.
  - Geography (hidden for National): options from `fetchGeoOptions`, which uses the location feature's `fetchStates`, `fetchZones`, `fetchDistricts` or `fetchCities` (`pageSize` 100, sorted by name ascending; key `queryKeys.hierarchy.geoOptions(level)`, `staleTime` 5 min).
  - Assignee: for City, the first 100 active reps from GET `/sales-incharge-admin/sales-incharges` (`status` `active`, `page_size` 100, `sort_by` `display_name`). For higher levels, GET `/sales-incharge-admin/hierarchy/available-sales-incharge-admins` (`page` 1, `page_size` 100, `sort_by` `display_name`, `sort_order` `asc`; key `queryKeys.salesInchargeAdmin.list()`).
  The option lists load only while the dialog is open. Save is enabled once a designation, an assignee and (for levels other than National) a geography are chosen.
- Add: POST `/sales-incharge-admin/hierarchy` ({ `parent_id`, `designation_id`, `sales_incharge_id` or `sales_incharge_admin_id`, `state_id` / `zone_id` / `district_id` / `city_id` }). The body carries the assignee key that matches the level and the one geography key for that level (none for National).
- Edit: PATCH `/sales-incharge-admin/hierarchy/{id}` with the same body except `parent_id`. The level stays fixed.
- Remove: a destructive confirm, then DELETE `/sales-incharge-admin/hierarchy/{id}`, which removes the node and everything under it. The success toast says so.
- All three mutations invalidate `queryKeys.hierarchy.all`. Errors use `toastApiError`, which shows the server's message for any status.
- Canvas (`PanCanvas`): dragging the background pans. Ctrl or ⌘ plus the wheel zooms, and a plain wheel pans. Clicks on `button`, `a`, `input`, `[role="listbox"]` and `[data-nopan]` are ignored. Zoom runs from 0.5 to 2 in 0.1 steps. Reset view sets the zoom back to 1 and centres the root, which also happens whenever the tree loads.

## Beat Allocation

**Beat Allocation (`/sales-incharge/beat-allocation`)**

**Purpose:** Allocates beats to one sales incharge and removes them, using two side-by-side tables: the beats still available and the beats already allocated.

**How it works:**
- Files: `features/sales-incharge/pages/beat-allocation-page.tsx`, `hooks/use-beat-allocation.ts`, `components/beat-allocation-panel.tsx`, `api/use-beat-allocation.ts`, `api/beat-allocation-api.ts`. Route guard: `requirePermission(…, 'beat:allocate')`. The Add and Remove buttons have no separate `useCan` check.
- Choosing the incharge:
  - `?data=` may carry `{ id }` (set by the list's Beat allocation action).
  - Without it, which is the case when the screen is opened from the sidebar, the first option in the picker is preselected.
  - The picker is the incharge's name in the header. It is filled by `useSalesInchargeSelect`: GET `/sales-incharge-admin/sales-incharges/options` (`page`, `page_size` 20, `search`, `status` `active`). Only `sales-incharge:lookup` is needed, the search is debounced by 300 ms, and the next page loads on scroll.
  - A deep-linked incharge that is missing from the loaded options is added to them from its detail record, so the name still shows.
  - Picking another incharge resets both tables and rewrites `?data=` with `replace: true`.
- Header details: GET `/sales-incharge-admin/sales-incharges/{id}` (`useSalesInchargeDetail`) for the photo, status badge, designation, mobile, email and employee code.
- Available table: GET `/sales-incharge-admin/sales-incharges/{id}/available-beats`. Allocated table: GET `/sales-incharge-admin/sales-incharges/{id}/beats`.
  - Both send `page`, `page_size` and `search`, and return rows under `beats`. The API function also supports `grade`, `distributor_id`, `sort_by` and `sort_order`, but this screen does not send them.
  - Each table keeps its own search and pagination (default page size 5; options `5`, `10`, `25` plus "All"). The search is not debounced, and a new search returns that table to page 1.
  - Query keys: `queryKeys.beatAllocation.available` / `allocated` (`inchargeId`, params), plus `availableInfinite` / `allocatedInfinite` in "All" mode.
- Rows are mapped to the beat-creation feature's `Beat` type. Columns: #, Beat (name, with the distributor names joined below it), Grade (`gradeLabel`), and the action button. `distributor_ids` and `distributor_names` are read as parallel arrays. When they are absent, the legacy `distributor_id` and `distributor_name` are used.
- Add: POST `/sales-incharge-admin/sales-incharges/{id}/beats` ({ `beat_id` }), with `beat_id` sent as a number. It needs no confirmation.
- Remove: a destructive `ConfirmDialog` (`keepOpenOnConfirm`), then DELETE `/sales-incharge-admin/sales-incharges/{id}/beats/{beatId}`. The dialog closes on success.
- Both mutations invalidate `queryKeys.beatAllocation.all` and show "<beat> allocated" or "<beat> removed". Errors use `toastApiError`. While either mutation runs, every action button is disabled, and the button of the beat being changed shows a spinner (`pendingId`).
- A 403 on either beat list renders `Forbidden`. When the active company changes, the screen returns to `/sales-incharge`.
