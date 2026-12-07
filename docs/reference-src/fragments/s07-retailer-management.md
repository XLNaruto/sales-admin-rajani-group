Retailers are the outlets a beat covers. The `retailer-management` feature holds the retailer master list and one create/edit form; an outlet's distributors are never linked directly but follow from its beat, so changing the beat is also how an outlet moves between firms. Outlets captured by reps in the field arrive with onboarding status `pending` and are approved or rejected from the list.

**Retailer Management (`/retailers`)**

**Purpose:** Server-filtered, paginated list of retailers with inline active/inactive toggle, onboarding approve/reject, beat allocation, a read-only detail dialog and delete.

**How it works:**
- Files: route `routes/_authenticated/retailers/index.tsx`, page `features/retailer-management/pages/retailers-page.tsx`, list logic `hooks/use-retailers-list.ts`, filters `components/retailer-toolbar.tsx`, dialogs `components/retailer-detail-dialog.tsx` and `components/retailer-beat-dialog.tsx`, API `api/retailer-api.ts` + `api/use-retailers.ts`. `routes/_authenticated/retailers/route.tsx` is an ungated `Outlet`; each child route guards itself.
- Permissions: route guard `retailer-master:list`. `retailer-master:create` shows "Add Retailer" and the `DraftsButton` in the header (and the empty-state button); `retailer-master:update` shows Edit and "Beat allocate" and enables the status toggle; `retailer-master:delete` shows Delete; `retailer-master:approve` shows Approve/Reject, only on rows whose `onboardingStatus` is `pending`. View details needs no extra key.
- List: GET `/sales-incharge-admin/retailers` (`page`, `page_size`, `search`, `status`, `onboarding_status`, `outlet_type_id`, `sort_by`, `sort_order`) with the list response shape, rows under `retailers`. Query keys `queryKeys.retailers.list(params)` and, for "All", `queryKeys.retailers.listInfinite(params)` with batches of `INFINITE_BATCH_SIZE`. Default page size 5, options 5 / 10 / 25 / 50 / All. `toQuery` also maps `beat_id`, `state_id`, `district_id`, `taluka_id`, `city_id` and `distributor_id`, but this screen never sets them.
- Filters (`FilterBar`): search ("shop, owner, mobile or code"), Outlet Type (from the outlet-type master, see the form), Onboarding (`pending` / `approved` / `rejected`), Status (`active` / `inactive`). Each facet uses `all` for unset and is dropped from the query. Any filter or sort change returns to page 1. The toolbar's refresh button refetches the active query (paged or infinite) and shows its `dataUpdatedAt`.
- Sorting is server-side: column `shopName` → `sort_by=shop_name`, `city` → `city_id`, `status` → `status`, direction `asc`/`desc`. Owner, Outlet Type, Beat and Onboarding are not sortable.
- Columns: #, Actions, Retailer (`shop_name`), Retailer Code, Status (switch), Onboarding (badge), Owner (first entry of `owners` with its mobile, and a `+N` badge whose tooltip lists the other owners), Outlet Type, Beat (`beat_name` with the `distributors` names below it), City. Missing values show "N/A". The row mapper `toDistributors` drops distributor entries with no name.
- Status toggle: PATCH `/sales-incharge-admin/retailers/{id}/status` ({ `status` }) with `active` or `inactive`; toast "Status updated". The create/update bodies never carry `status`.
- Approve / Reject: `ConfirmDialog`, then PATCH `/sales-incharge-admin/retailers/{id}/onboarding` ({ `action` }) with `approve` or `reject`; there is no reason field. The dialog copy says rejecting deactivates the outlet and a later edit reopens the request. Success toast "`<shop>` approved/rejected"; errors go through `toastMutationError` with the title "Can't approve/reject `<shop>`" (a 409 means the outlet is already in that state).
- Delete: destructive `ConfirmDialog`, then DELETE `/sales-incharge-admin/retailers/{id}`. On error the dialog stays open and `toastMutationError` uses the title "Can't remove `<shop>`".
- Beat allocate (`RetailerBeatDialog`): one `Combobox` fed by GET `/sales-incharge-admin/beats/options` (`page`, `search`) through `useBeatOptions` (scroll-lazy, debounced server search, needs `beat:lookup` rather than `beat:list`). It is seeded with the row's `beatId`; a label cache keeps the selected beat's name when search or paging drops it from the loaded options. Save is enabled only when a beat is picked and it differs from the current one, so the dialog never unassigns. PATCH `/sales-incharge-admin/retailers/{id}/beat` ({ `beat_id` }) with a numeric id; on success it invalidates `queryKeys.retailers.all`, `queryKeys.retailers.detail(id)` and `queryKeys.beats.all`. A 404 (outlet or beat gone) shows the server message in a toast; other errors use `toastMutationError`.
- View details (`RetailerDetailDialog`): GET `/sales-incharge-admin/retailers/{id}` under `queryKeys.retailers.detailView(id)`, mapped by `fetchRetailerDetail`. Sections: header badges (status, onboarding, code, outlet type), Shop, Owners & Partners (each owner's mobile, alternate mobile, birth date and marriage anniversary as `dd-MM-yyyy`), Address (address line, address, landmark, market, beat, distributor(s), state, zone, district, taluka, city, pincode, geo location via `GeoLocationValue`, resolved address), Field Activity (`visit_count`, `last_visit_at`, `last_order_at` as `dd-MM-yyyy HH:mm`) and Shop Photo (`mediaUrl(shop_photo_path)` in the lightbox `PreviewTrigger`).
- Navigation: Add → `/retailers/create`; Edit → `/retailers/create?data=` with `{ id }`; a draft from `DraftsButton` → `/retailers/create?data=` with `{ draftId }`.
- A company switch (`useOnCompanySwitch`) closes the detail and beat dialogs, clears pending confirmations and resets the filters. A 403 on the list load renders `Forbidden` instead of the table.

### Create / Edit Retailer

**Add / Edit Retailer (`/retailers/create`)**

**Purpose:** One form that creates a retailer, edits an existing one (`?data=` with `id`) or resumes a local draft (`?data=` with `draftId`).

**How it works:**
- Files: route `routes/_authenticated/retailers/create.tsx` (`validateSearch: validateDataSearch`), page `features/retailer-management/pages/retailer-create-page.tsx`, form logic `hooks/use-retailer-form.ts`, schema and defaults `lib/retailer-form.ts`, helpers `lib/retailer-reference.ts` (`splitLatLng`, `coordKey`), owners control `components/owner-partners-field.tsx`, selects `hooks/use-retailer-selects.ts`; geography selects come from `@/features/location`, the nearest-beat lookup from `@/features/beat-creation`, and the location field is the shared `components/maps/geo-location-picker.tsx`.
- Permissions: route guard `retailer-master:create` or `retailer-master:update` (either one passes, because the route serves both modes). There are no `useCan` checks inside the form.
- Modes: the page decrypts `data`; an `id` switches to edit (title "Edit Retailer", button "Update Retailer"), a `draftId` resumes a draft, neither is a fresh create (title "Add Retailer", button "Save Retailer"). Edit loads GET `/sales-incharge-admin/retailers/{id}` under `queryKeys.retailers.detail(id)` through `fetchRetailer`, which returns form values, the saved `shop_photo_path`, display names for the five geography ids (`geoLabels`) and the beat name, then `reset`s the form. While loading, on load error, or while a draft is restored, the page shows only a message card.
- `useRedirectOnCompanySwitch('/retailers')` leaves the form when the active company changes.
- Validation mode is `onTouched`. On an invalid submit the hook scrolls to the first `[data-error]` element and focuses its control (`shouldFocusError` is off so Combobox and date controls are handled too).

The `retailerSchema` fields (`lib/retailer-form.ts`):

| Field (form key) | UI control | Rule |
|---|---|---|
| `code` | none (no input on the page) | optional string; in edit mode the saved `retailer_code` is seeded and resent |
| `shopName` | Shop Name input | trimmed, min 2 ("Enter the shop's name") |
| `owners` | Owners / Partners card + dialog | array of `retailerOwnerSchema`, min 1 ("Add at least one owner / partner"), max 20 |
| `addressLine` | Address Line textarea | optional |
| `address` | Full Address textarea | optional |
| `landmark` | Landmark input | optional |
| `market` | Market input | optional |
| `cityId` | City/Village combobox | required ("Select a city") |
| `talukaId` | Taluka combobox | required ("Select a taluka") |
| `districtId` | District combobox | required ("Select a district") |
| `zoneId` | Zone combobox | required ("Select a zone") |
| `stateId` | State combobox | required ("Select a state") |
| `pincode` | Pincode input | optional; if set must match `^\d{6}$` |
| `geoLocation` | Geo Location Of Shop picker | optional `"lat, lng"` string |
| `formattedAddress` | none (derived) | optional; reverse-geocoded from `geoLocation` |
| `beatId` | Beat combobox (clearable) | optional |
| `outletTypeId` | Outlet Type combobox | optional |
| `shopPhoto` | Shop Photo `FileInput` (`accept="image/*"`) | optional array of `File` |

`retailerOwnerSchema`, applied per owner inside the dialog:

| Field | Rule |
|---|---|
| `name` | trimmed, min 2 ("Enter the owner's / partner's name"), max 200 |
| `mobile` | `^\d{10}$` |
| `alternateMobile` | optional; if set `^\d{10}$` and different from `mobile` |
| `birthDate` | optional `yyyy-MM-dd`; date picker years 1940 to current, max date today minus 18 years |
| `anniversaryDate` | optional; must be later than `birthDate` when both are set; picker years 1960 to current, min date the birth date, max today |

- Owners / Partners: the form field shows a summary card with a chip per owner (edit and remove shortcuts). "Manage Owners" opens a dialog with an add/edit sub-form and a table of the owners already added. "Add Owner"/"Update Owner" validates the sub-form with `retailerOwnerSchema.safeParse`, rejects a mobile already used by another owner ("This mobile number is already added") and a 21st owner, then writes straight to the form value; "Done" only closes the dialog. Mobile inputs accept digits only, capped at 10. The first owner is the primary owner, and the list is always sent complete because the API replaces the whole `owners` list on each save. Errors inside the array surface on the card as "Some owner details are incomplete. Open “Manage Owners” to fix them."
- Territory selects: each level is a scroll-lazy, debounced server-searched `Combobox` (`useStateSelect`, `useZoneSelect(stateId)`, `useDistrictSelect(zoneId)`, `useTalukaSelect(districtId)`), calling GET `/sales-incharge-admin/states`, `/zones` (`state_id`), `/districts` (`zone_id`), `/talukas` (`district_id`) with `page`, `page_size` 50, `search`, `sort_by=name`, `sort_order=asc`. The city select is deliberately unscoped (`useCitySelect(undefined, { alwaysEnabled: true })`): GET `/sales-incharge-admin/cities` never sends `taluka_id`.
  - Picking a city back-fills `talukaId`, `districtId`, `zoneId` and `stateId` from the city row's ancestry (with `shouldValidate`), and sets `geoLabels` so the triggers show names before their options load.
  - Picking a level manually clears every level below it (State clears zone, district, taluka and city; Zone clears district, taluka and city; and so on) and trims `geoLabels` to match.
- Geo location: `GeoLocationPicker` stores `"lat, lng"` with 6 decimals. Its inline `PlaceSearchInput` uses the Google Places JavaScript `AutocompleteSuggestion.fetchAutocompleteSuggestions` (min 2 characters, 250 ms debounce, one `AutocompleteSessionToken` per pick) and `fetchFields({ fields: ['location'] })` on the chosen prediction. "Pick on map" opens a "Choose location" dialog with a Google map (default centre `22.3, 70.8`, zoom 6, or zoom 15 on the saved point): click or drag the pin, search, "My location" (`navigator.geolocation`) or Satellite (`hybrid`) toggle; "Save location" is enabled once a valid point is set. The `places` feature (`usePlaceAtPoint`) is not used by this form.
- `formattedAddress` is never typed: whenever the pinned coordinate changes, `reverseGeocode` (Google `Geocoder`) writes the formatted address; clearing the pin clears it.
- Nearest-beat prefill: when a pin is set and that coordinate is not "settled", `useNearestBeat` calls GET `/sales-incharge-admin/beats/nearest` (`latitude`, `longitude`), key `queryKeys.beats.nearest(lat, lng)`, `staleTime` 5 min, `retry: false`. The response is `{ resolved, beat_id, beat_name, distance_metres, votes, considered, source }` (`source` one of `neighbour_vote`, `beat_pin`, `unresolved`).
  - A resolved answer writes `beatId` and the beat label; an unresolved one leaves the current beat untouched. Either way the coordinate becomes settled, so no further lookup runs until the pin moves.
  - An edit record that already has a beat, or a restored draft that has one, starts settled on its saved pin, so its beat is not replaced on open. A record or draft with a pin but no beat triggers a lookup straight away.
  - The Beat field's hint reports the state: no pin, "Finding the nearest beat…", nothing found, or "Auto-detected from the pinned location (nearest outlet ~N m / N.N km away)".
  - The Beat combobox itself uses `beats/options` (`useBeatOptions`) and is `clearable`; leaving it empty saves the outlet with no beat.
- Outlet Type: `useOutletTypeOptions` loads the whole master once with GET `/sales-incharge-admin/outlet-types` (`page_size` 100, `sort_by=type_name`, `sort_order=asc`), key `queryKeys.masters.outletTypes(params)`, `staleTime` 5 min, and the `Combobox` searches it locally.
- Shop photo: one image. On submit the first picked file goes through the presigned upload at POST `/sales-incharge-admin/retailers/shop-photos/presign`. In edit mode the saved path is shown as an existing file that can be removed; an untouched photo is resent as its saved path.
- Save body (built by `buildScalarBody` in `api/retailer-api.ts`; blank strings become `undefined` and are omitted):
  - Create: POST `/sales-incharge-admin/retailers` ({ `retailer_code`, `shop_name`, `owners`: [{ `name`, `mobile`, `alternate_mobile`, `birth_date`, `marriage_anniversary` }], `address_line`, `address`, `formatted_address`, `landmark`, `market`, `state_id`, `zone_id`, `district_id`, `taluka_id`, `city_id`, `pincode`, `beat_id`, `latitude`, `longitude`, `outlet_type_id`, `shop_photo_path` }).
  - Update: PATCH `/sales-incharge-admin/retailers/{id}` with the same keys; `shop_photo_path` is the new key, else the kept saved path, else omitted.
  - Owner `alternate_mobile`, `birth_date` and `marriage_anniversary` are sent as explicit `null` when blank. `beat_id` is always present, `null` when no beat is chosen (that is how an outlet is detached from its beat). Numeric-looking ids are sent as numbers (`toId`). `latitude` and `longitude` are split from the picker string by `splitLatLng` and sent as strings. `status` is never sent.
- On success: create invalidates `queryKeys.retailers.all`; update also invalidates `queryKeys.retailers.detail(id)`. The draft is cleared, a sonner toast "`<shop>` created/updated" is shown, and the page navigates to `/retailers`. Errors use `toastMutationError` with "Couldn't create/update the retailer. Please try again." (409 shows the server text, for example a duplicate code).
- Drafts: form drafts with key `retailer:create` (`RETAILER_DRAFT_KEY`), create mode only, file field `shopPhoto` stored separately. The draft label is the shop name (or "Untitled retailer") and the summary is the first owner's name and mobile and the market. A new draft's id is written into the URL (`?data=` `{ draftId }`, `replace`). In the header `DraftsButton`, "Start a new blank draft" resets the form, the labels and the settled coordinate, and navigates to `/retailers/create` without `data`; picking another draft navigates to its `?data=`.
