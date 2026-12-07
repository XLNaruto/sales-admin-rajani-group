A beat is a named route that a salesman covers. It has a grade (`local` or `rural`) and is mapped to one or more distributors. The Beat Creation screen is the master for beats. The `beat-creation` feature also exports the beat dropdown feed (`useBeatOptionsInfinite`), the nearest-beat lookup (`useNearestBeat`) and the generic form helpers `Field`, `DatePicker` and `MultiSelect`, which the retailer, distributor, master-management, sales-incharge and location-tracking features import. The last sub-section covers the shared geography masters, the Google Places integration and the map components that several forms reuse.

**Beat Creation (`/beats`)**

**Purpose:** Lists beats with search, a grade filter and server-side sorting, and creates, edits and deletes them in a modal.

**How it works:**
- Files: route `routes/_authenticated/beats/index.tsx` (`route.tsx` is a bare `Outlet` layout), page `features/beat-creation/pages/beats-page.tsx`, state hook `hooks/use-beats-list.ts`, form hook `hooks/use-beat-form.ts`, dialog `components/beat-form-dialog.tsx`, API `api/beat-api.ts` and `api/use-beats.ts`. Endpoints come from `endpoints.BEAT`, query keys from `queryKeys.beats`.
- Permissions: the route guard is `beat:list`. "Add Beat" in the header and in the empty state needs `beat:create`. The row Edit button needs `beat:update` and the row Delete button needs `beat:delete`, both checked with `useCan().can`. A 403 on the list load renders `<Forbidden />` instead of the table.
- List: GET `/sales-incharge-admin/beats` (`page`, `page_size`, `search`, `grade`, `sort_by`, `sort_order`), rows under `beats`. `toQuery` omits empty values. The default page size is `5`, with `pageSizeOptions` `[5, 10, 25, 50]` plus "All". "All" switches to `useBeatsInfinite` (key `queryKeys.beats.listInfinite`) in batches of `INFINITE_BATCH_SIZE`. Only one of the two queries is enabled at a time. The paged query uses `keepPreviousData`.
- Filters (`BeatToolbar`, state in `useBeatsList`): a search box ("Search by beat name…") and a Grade facet with All Grades, Local and Rural. Search is trimmed and sent only when non-empty, and `grade` is omitted when set to `all`. A change to a filter or to sorting returns to page 1. The filter card carries the shared refresh control, which refetches whichever query is active and shows when the rows were fetched.
- Sorting: only Beat and Grade are sortable. `SORT_BY_COLUMN` maps `beatName` → `name` and `beatGrade` → `grade`. `sort_order` is sent only when a sort column is set. The types also allow `created_at` and `updated_at`, but no column uses them.
- Columns: `#`, Actions, Beat (`beatName`), Grade (`gradeLabel`, "N/A" when empty), Distributors. `BeatDistributorsCell` shows the first `INLINE_LIMIT` (2) names inline with a tooltip each. A `+n` chip opens a `Dialog` that lists every distributor mapped to the beat.
- Row mapping (`toBeat` / `toDistributors`): the backend can return distributors in three shapes, and the client accepts all three. In order of preference: an expanded `distributors` array (id from `distributor_id` or `id`, name from `firm_name`, `name` or `distributor_name`); the parallel arrays `distributor_ids` and `distributor_names`; or a single legacy `distributor_id` / `distributor_name`. A missing name falls back to the id. `grade` is free text on the wire; an unknown value is shown as-is. `city_id`, `created_at` and `updated_at` are accepted by `beatRowSchema` but not mapped.
- Delete: a destructive `ConfirmDialog` ("Delete this beat?") calls DELETE `/sales-incharge-admin/beats/{id}`. On success it toasts "`<beatName>` removed" and invalidates `queryKeys.beats.all`.
- Toasts differ from the convention. Success messages call sonner `toast.success` directly ("Beat created", "Beat updated", "`<name>` removed"). Errors go through `toastApiError` (`src/lib/api-toast.ts`), which shows the server's message for any failure, not only a 409. The fallbacks are "Couldn't save the beat." and "Couldn't remove the beat.".
- `endpoints.BEAT.STATUS` (`/sales-incharge-admin/beats/{id}/status`) is declared, but nothing in `src` calls it. The screen has no status toggle.

**Add / Edit Beat dialog**

**Purpose:** Creates a beat or edits one in a modal on top of the list.

**How it works:**
- `BeatFormDialog` is mounted only while `modalOpen` is true. `editId` is `null` for create and the beat id for edit. In edit mode `useBeat(id)` loads GET `/sales-incharge-admin/beats/{id}` (key `queryKeys.beats.detail(id)`). The dialog shows "Loading beat…" while it loads and an inline "Couldn't load this beat" message on failure. `fetchBeat` maps the record to form values. `toFormGrade` turns any grade other than `local` or `rural` into `local`.
- The schema is `beatSchema` in `lib/beat-form.ts`, with defaults `{ beatName: '', beatGrade: 'local', distributorIds: [] }`:

| Field | Control | Rule (message) |
|---|---|---|
| Beat Name (`beatName`) | `Input`, placeholder "e.g. Rajkot City Central" | `z.string().min(2)` ("Enter the beat name") |
| Beat Grade (`beatGrade`) | `Combobox` with `BEAT_GRADES` (Local, Rural) | `z.enum(['local', 'rural'])` ("Select a beat grade") |
| Distributors (`distributorIds`) | feature-local `MultiSelect` with chips | `z.array(z.string()).min(1)` ("Select at least one distributor") |

- The beat form has no geography field. City, zone and the other levels are neither shown nor sent, although the endpoint comment and the row schema mention `city_id`.
- Distributor options come from `useDistributorOptions` (`hooks/use-beat-selects.ts`). It calls GET `/sales-incharge-admin/distributors/options` (`page`, `search`, `status`=`active`) through `useDistributorOptionsInfinite` from `distributor-management`. No `page_size` is sent. Search is server-side and debounced by `useDebouncedValue` (300 ms), and the next page loads when the list is scrolled within 48 px (`SCROLL_END_THRESHOLD`) of the bottom. The hook comment says this endpoint needs only `distributor-master:lookup`; that is not verifiable from the client code.
- Selected chips keep their labels when the selected options are not on the loaded page. The dialog keeps a `useRef` map of every id → label it has seen, seeded from the loaded beat's `distributors`. Selected ids missing from the current options are prepended to the option list.
- Submit: POST `/sales-incharge-admin/beats` or PATCH `/sales-incharge-admin/beats/{id}` with ({ `name`, `grade`, `distributor_ids` }). `name` is trimmed. Each distributor id is sent as a number when it parses as one and as a string otherwise (`toId`). Create invalidates `queryKeys.beats.all`; update also invalidates `queryKeys.beats.detail(id)`. On success the dialog closes.

### Beat exports used by other features

**Beat options and nearest beat**

**Purpose:** Supplies other screens with the beat dropdown and the beat suggestion for a pinned coordinate.

**How it works:**
- `useBeatOptionsInfinite` calls GET `/sales-incharge-admin/beats/options` (`page`, `page_size`, `search`). It reads `beats: [{ id, name }]` and uses key `queryKeys.beats.options`. The endpoint comment says it is gated on `beat:lookup` rather than `beat:list`. Users: the retailer form's beat select and the Location Tracking beat filter.
- `useNearestBeat(latitude, longitude)` calls GET `/sales-incharge-admin/beats/nearest` (`latitude`, `longitude`) and stays idle until both values are present. Key `queryKeys.beats.nearest(lat, lng)`, `staleTime` 5 minutes, `retry: false`. The response maps to `{ resolved, beatId, beatName, distanceMetres, votes, considered, source }`. `source` is `neighbour_vote`, `beat_pin` or `unresolved`; an unknown value is caught as `unresolved`. `resolved: false` with a null beat is a valid answer, not an error. Per the code comments, the server picks the beat by a majority vote of the nearest geo-tagged outlets. The retailer form (`use-retailer-form.ts`) uses it to prefill the beat once the shop is pinned.
- `Field` is a labelled wrapper. It shows a `required` marker unless `optional` is set, and shows `error` or else `hint` under the control. `DatePicker` wraps `react-date-picker`: value is a `yyyy-MM-dd` string, display format `dd-MM-yyyy`, default range 1950–2035, and `minDate` / `maxDate` override the range. When nothing is picked and `maxDate` is set, the calendar opens on the `maxDate` month. `MultiSelect` filters options on the client unless `onSearchChange` is passed, in which case the search box is forwarded to the caller.

### Shared geography and places

**Geography masters (`features/location`)**

**Purpose:** Read-only, cascading State → Zone → District → Taluka → City dropdown data for the distributor, retailer, daily-summary and journey-plan forms.

**How it works:**
- Endpoints (`endpoints.LOCATION`): GET `/sales-incharge-admin/states`, `/zones` (`state_id`), `/districts` (`zone_id`), `/talukas` (`district_id`) and `/cities` (`taluka_id`). Every level also accepts `page`, `page_size`, `id`, `search`, `sort_by` (`name`, `created_at` or `updated_at`) and `sort_order`. Rows come under `states`, `zones`, `districts`, `talukas` and `cities`. `listResponseSchema` in `features/location/schemas.ts` normalises each one to the list shape. Parent ids and names are `nullish`. A city row also carries `district_id`, `zone_id` and `state_id` with their names.
- Hooks (`api/use-location.ts`): `useStates` … `useCities` (paged, `keepPreviousData`) and `useStatesInfinite` … `useCitiesInfinite` (`LOCATION_PAGE_SIZE` 50 per page; the code comment says the server caps `page_size` at 100). Both sets use `staleTime` 5 minutes and keys `queryKeys.location.states/zones/districts/talukas/cities(params)`. A level below State stays disabled until its parent id is set, unless `enabled` is passed. Outside the feature, only the infinite hooks are used, through the select hooks; `sales-incharge/api/hierarchy-api.ts` calls the `fetch*` functions directly.
- Select hooks (`hooks/use-location-select.ts`): `useStateSelect()`, `useZoneSelect(stateId)`, `useDistrictSelect(zoneId)`, `useTalukaSelect(districtId)` and `useCitySelect(talukaId, { alwaysEnabled? })`. Each returns `{ options, items, loading, onScrollEnd, onSearchChange }`, ready to spread onto a lazy `Combobox`. Search is debounced (300 ms). Every request sends `sort_by=name&sort_order=asc` (`NAME_ASC`), because the API defaults to `desc`. `toLocationOptions` turns rows into string-valued options.
- City-first forms: `useCitySelect(undefined, { alwaysEnabled: true })` lists every city with no `taluka_id`. A form reads the picked city's ancestry ids from `items` and fills in the parent levels from them. The distributor and retailer create pages and the journey plan use this. `GeoLabels` (keyed `stateId` … `cityId`) holds display names for ids whose option has not been fetched yet.

**Google Places (`features/places`)**

**Purpose:** Shows which real place a GPS coordinate is nearest to, as a preview card in map popups.

**How it works:**
- `api/places-api.ts` has its own axios instance with `baseURL` `https://places.googleapis.com/v1` and header `X-Goog-Api-Key` set to `VITE_GOOGLE_MAPS_KEY`. It does not go through `http`, so no bearer token is sent. Every call sends an `X-Goog-FieldMask`.
- POST `/places:searchNearby` ({ `maxResultCount`: 1, `rankPreference`: `DISTANCE`, `locationRestriction.circle` { `center` { `latitude`, `longitude` }, `radius` } }) with field mask `places.id`. The default radius is 60 m. `findPlaceIdNear` returns the first id or `null`.
- GET `/places/{placeId}` with mask `id,displayName,primaryTypeDisplayName,formattedAddress,rating,userRatingCount,currentOpeningHours.openNow,nationalPhoneNumber,photos,googleMapsUri`. It maps to `PlaceDetails` { `id`, `name` ("Unnamed place" when absent), `category`, `rating`, `ratingCount`, `address`, `openNow`, `phone`, `photoName` (first photo), `mapsUri` }. Both calls catch every error and return `null`; they never throw.
- Photos: `placePhotoUrl(photoName, maxHeightPx = 220)` returns `https://places.googleapis.com/v1/{photoName}/media?maxHeightPx=…&key=…`, which is used directly as an `<img src>`.
- Hooks: `usePlaceAtPoint(lat, lng, { enabled })` runs in two steps, first the nearest id (key `queryKeys.places.near(lat, lng)`) and then `usePlaceDetails(id)` (key `queryKeys.places.details(id)`). Both use `staleTime` and `gcTime` 24 h and `retry: false`. Coordinates are passed as strings and used as cache keys exactly as received. The hook returns `{ place, isLoading, isEmpty }`; `isEmpty` means the lookup finished and found no place.
- `PlacePreviewCard` renders an optional `header`, then the photo, name, rating stars (rounded to the nearest half), category, a two-line address with a tooltip, "Open now" / "Closed now" (omitted when `openNow` is null), and Directions and phone links. Directions uses `mapsUri`, or else `https://www.google.com/maps/dir/?api=1&destination=lat,lng` from `destination`. With no place it shows "No place is registered at this position.". Users: the location-tracking popups (`fix-popup.tsx`) and the journey-management trail popups (`trail-popup.tsx`).

**Map components (`src/components/maps`)**

**Purpose:** Reusable Google Maps and Leaflet building blocks.

**How it works:**
- `useGoogleMaps()` (`src/hooks/use-google-maps.ts`) injects one `<script id="google-maps-js">` with `libraries=places,geometry&v=weekly`. Callers share the load promise. It returns `{ status, ready }`, where `status` is `idle`, `loading`, `ready` or `error`. A failed load clears the promise so that a later mount retries.
- `GeoLocationPicker` stores its value as a `"lat, lng"` string with 6 decimals. It has an inline `PlaceSearchInput` and a "Pick on map" button. The button opens a "Choose location" `Dialog` with a draggable marker: click or drag to move it, "My location" (`navigator.geolocation`), and a Satellite toggle (`hybrid` / `roadmap`). The default centre is `22.3, 70.8` at zoom 6, or the current value at zoom 15. "Save location" is disabled until a valid point is set. `parseLatLng` rejects non-finite values and values with an absolute latitude above 90 or longitude above 180. Addresses come from `reverseGeocode` (`src/lib/reverse-geocode.ts`, one shared `google.maps.Geocoder`, which resolves to `''` on failure). In edit mode a stored value is reverse-geocoded so the box shows a name. Users: the distributor and retailer create pages.
- `GeoLocationValue` is the read-only version: the reverse-geocoded name above the raw `"lat, lng"`, or "N/A". Used in the distributor and retailer detail dialogs.
- `PlaceSearchInput` uses the Places (New) `AutocompleteSuggestion.fetchAutocompleteSuggestions` from the Maps JS SDK. It needs at least 2 characters and waits 250 ms after typing. One `AutocompleteSessionToken` covers a search session and is dropped after a pick. A pick fetches the `location` field and calls `onSelect({ lat, lng, label })`. Setting `displayValue` from outside fills the box without starting a search.
- `MapLayersControl` is a React panel on a `google.maps.Map` for switching the base map between `roadmap` (Default), `satellite`, `hybrid` and `terrain`. There are no traffic or transit overlays. Users: the fleet and trail maps and the journey day-trail map.
- `marker-icon.tsx` → `markerBadge(spec)` renders a lucide icon inside a ring as an SVG data-URI `google.maps.Icon`, anchored at its centre and cached per spec.
- `SalesmanMap` is a Leaflet map (tiles from `VITE_MAP_TILE_URL`, default centre `22.3, 70.8`, zoom 11) with coloured `CircleMarker`s (`online`, `offline`, `suspicious`) and an optional route polyline. Nothing in `src` imports it.
