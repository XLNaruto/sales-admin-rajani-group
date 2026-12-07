## Live Map

**Live Map (`/journey/live-map`)**

**Purpose:** Shows one sales incharge's calendar month as it actually happened, one card per date, with the month's headline totals, and opens any day's trail.

**How it works:**
- Files: route `routes/_authenticated/journey/live-map.tsx`, page `features/journey-management/pages/live-map-page.tsx`, state hook `hooks/use-live-map.ts`, query hook `api/use-live-day.ts` (`useLiveMonth`), fetcher `api/live-day-api.ts` (`fetchLiveMonth`), helpers `lib/live-day-metrics.ts` and `lib/journey-format.ts`, components `live-day-card.tsx`, `live-stat-rail.tsx`, `day-scope-segments.tsx`, `counter-grid.tsx`, `month-stepper.tsx`, `card-pagination.tsx`, `live-map-skeleton.tsx`.
- Permission: the route guard is `requirePermission(…, 'live-day:read')`, the same key as the sidebar item. The screen is read-only and has no `useCan()` / `<Can>` gates.
- `?data=` params: `{ id, month }`, where `id` is the sales incharge id and `month` is `yyyy-MM`. With no token, `month` defaults to `currentMonth()` and `id` to `firstValue` of the incharge picker, which is the first option it loads. Changing the incharge or the month navigates to `/journey/live-map` with a new token (`replace: true`) and resets the card page to 1. Selecting the incharge or month already on screen does nothing.
- Incharge picker: the header's inline `Combobox` (`withAvatars`) is fed by `useSalesInchargeSelect()` from `@/features/sales-incharge`. It sends GET `/sales-incharge-admin/sales-incharges/options` (`page`, `page_size` 20, `search`, `status` `active`), with a debounced server-side search and the next page loaded on scroll end.
- Data: GET `/sales-incharge-admin/live-day/summaries` (`sales_incharge_id`, `from_date`, `to_date`). `sales_incharge_id` is sent as a number when the id parses as one. The date range is `monthRange(month)`, the first and last day of the month. The server caps a range at 31 days and clamps a longer one, so the screen always asks for exactly one month. The response is not paginated.
  - Query key `queryKeys.journey.liveDays({ inchargeId, fromDate, toDate })`. The query is `enabled` only once an incharge id exists. It uses `placeholderData: keepPreviousData`, so the previous month stays on screen while the next one loads.
  - There is no polling (`refetchInterval`) and no socket subscription. The data refreshes only through the standard query `staleTime` and on a change of incharge or month.
- Response mapping (`fetchLiveMonth`): each `rep_day_summaries` row becomes a `RepDaySummary` with `date`, `status`, `activity_codes`, `activity_names`, `distributor_ids`, `distributor_names`, `beat_ids`, `beat_names`, `counters`, `distance_metres`, `mock_suspected_count`, `day_start_at`, `day_end_at` and `day_start_address`. `status` is kept only when it is one of `worked`, `official_work`, `leave`, `holiday`, `weekly_off` or `not_started`; any other value becomes `not_started`. `counters` `{ sc, tc, in_turn, ovt, to, pc, ovc }` is renamed to camelCase, and a missing object becomes all zeros. `totals` `{ days, days_on_field, off_days, gps_flagged_days, total_calls, productive_calls, productivity_percentage, avg_calls_per_day, distance_metres }` defaults each field to 0.
- Every headline figure comes from `totals` and is never recomputed on the client.
  - The header shows a "`daysOnField` of `days` days on field" chip, and a red "N GPS flagged" chip when `gps_flagged_days` is above 0.
  - `LiveStatRail` shows Total calls, Productive calls, Productivity (`productivity_percentage`), Days on field and Avg calls / day. Productivity is green at 60 or more (`PRODUCTIVITY_GOOD`), amber at 35 or more (`PRODUCTIVITY_FAIR`) and red below that. A tooltip on Avg calls / day explains that it is averaged over days on field.
  - A line beside the scope pills shows "`toKm(distance_metres)` km travelled across `<month>`", in whole kilometres.
- Scope pills (`DayScopeSegments`): All days, On field and Off days. Their counts come from `totals` (`days`, `days_on_field`, `off_days`). The filtering itself is client-side in `daysInScope`. A day is on field when `status` is `worked` or `official_work` (`isOnField`); Off days is every other day. Changing the scope resets the page to 1. A scope with no days shows the empty state "Nothing in this slice".
- Cards are paged client-side: `DAYS_PER_PAGE` is 8. If the scope shrinks below the current page, the page is clamped to the last page in the same render. `CardPagination` shows "from–to of N days". The rail, the pills and the grid render together behind `LiveMapSkeleton` while `isLoading` is true.
- `MonthStepper` (previous, next and a month picker) is the only date control. `shiftMonth` moves by one month, and future months are not blocked. "Today" is read once per mount (`todayISO()`).
- Each card (`LiveDayCard`) is a `Link` to `/journey/live-day` with the `?data=` param `{ id: inchargeId, date }`.
  - Date line: the date, with "· today" when the date is today and "· not yet" when it is after today.
  - A red shield icon appears when `mock_suspected_count` is above 0.
  - One badge per `activity_names` entry. With no activity, the badge falls back to the status label (`STATUS_LABEL`). Badge tone: `secondary` when the day is off field, `default` for `worked`, `warning` for `official_work`.
  - Distance in whole km, shown when above 0.
  - Day start: `day_start_address`, or "Checked in" when the address is empty, with `start → end` times formatted `hh:mm a`. Without a start time the field reads "N/A".
  - Beat or Beats: the comma-joined `beat_names`, or "N/A".
  - A `CounterGrid` of TC, PC, OVC, In turn, TO and OVT. PC turns green and OVT amber when above 0.
  - Off-field days get a dashed border, today a primary ring, and flagged days a destructive border.
- Company switch: `useResetDataOnCompanySwitch()` drops the `?data=` token and stays on the screen. The picker then falls back to the new company's first sales incharge.

### Day Trail

**Day Trail (`/journey/live-day`)**

**Purpose:** Shows one sales incharge's single day: the counters, attendance, a punch-by-punch timeline, the planned stops that were missed, and the same day drawn on a Google map with a road-following route.

**How it works:**
- Files: route `routes/_authenticated/journey/live-day.tsx`, page `features/journey-management/pages/live-day-page.tsx`, state hook `hooks/use-live-day.ts`, query hook `api/use-live-day.ts` (`useLiveDayDetail`), fetcher `api/live-day-api.ts` (`fetchLiveDay`), map `components/day-trail-map.tsx`, popups `components/trail-popup.tsx`, legend `components/trail-legend.tsx`, sidebar `components/day-counter-tiles.tsx` and `components/day-timeline.tsx`, route geometry `hooks/use-road-route.ts` and `lib/road-route.ts`, marker vocabulary `lib/visit-kinds.ts`, filters `lib/live-day-metrics.ts`, reserved selection ids `lib/trail-selection.ts`.
- There is no sidebar item; `extraTitles` names the screen "Day Trail". It opens from a Live Map day card, or from the Daily Summary drill-down (`features/daily-summary/hooks/use-daily-summary-screen.ts`). The route guard is `requirePermission(…, 'live-day:read')`, and nothing on the screen is gated further.
- `?data=` params: `{ id, date, from?, backData? }`. `date` is `yyyy-MM-dd`. With no token, `date` defaults to today and `id` to the picker's `firstValue`.
  - `from` is accepted only when it is a key of `ORIGIN_ROUTES`. The only key is `daily-summary` (`{ to: '/daily-summary', label: 'Daily Summary' }`). `backData` is the origin screen's own `?data=` token.
  - Changing the incharge or the date navigates to `/journey/live-day` with `replace: true`, carries `from` and `backData` forward, and resets the trail filter to `all`.
- Header: an inline incharge `Combobox` (the same `useSalesInchargeSelect` picker as the Live Map); a status badge from `STATUS_LABEL`; a red "N mock-location hit(s)" chip when `mock_suspected_count` is above 0; and a `DayStepper` with `max` set to today, so it cannot step into a future date.
  - A "Month" link returns to `/journey/live-map` with `{ id, month: monthOf(date) }`.
  - When a `from` origin is present, a Back link goes to the origin route with `?data=backData`.
  - `TrailLegend` sits under the header because it filters both the timeline and the map.
- Data: GET `/sales-incharge-admin/live-day/detail` (`sales_incharge_id`, `date`), under query key `queryKeys.journey.liveDay(inchargeId, date)`. The query is enabled only when both values are set. There is no polling and no socket subscription. While loading, `DaySkeleton` renders. When there is no data (including a failed request), the empty state reads "No data for this date".
- Response mapping (`toDetail`):
  - `timeline[]` becomes `DayVisit`s: `id` `visit-<visit_id>`, `day_sequence`, `at` (as `hh:mm a`), `party_name` (or "Unnamed outlet"), `beat_name`, `is_productive`, `order_value`, `dwell_seconds`, `reason`, and `point` from `latitude` / `longitude`. Coordinates arrive as strings and are parsed to numbers here; the point is `null` when either half is missing or not finite.
  - The marker kind (`toKind`): `stop_type` `distributor` gives `distributor`. Otherwise `call_type` maps `in_turn` to `in-turn`, `out_of_turn` to `ovt` and `telephonic` to `telephonic`. Anything else becomes `in-turn`.
  - `route` `{ drawable, state, origin, distance_metres, points[] }`: `points` become `VisitMarker`s with `id` `visit-<visit_id>` or `stop-<journey_plan_stop_id>`. Points with no coordinates are dropped. `state` defaults to `no_mapped_points`.
  - `not_visited[]` becomes `ScheduledOutlet`s: `id` `stop-<stop_id>`, `party_name`, `stop_type` (default `retailer`), `planned_sequence` and `point`.
  - `attendance` gives `dayStartAt`, `dayEndAt`, `elapsedSeconds`, `workingSeconds`, `checkIn` / `checkOut` points and `day_start_address` / `day_end_address`. A missing `attendance` object leaves all of these `null`.
  - `beats[]` keeps the order the incharge worked them, with a "Beat `<id>`" fallback name. `on_allocation` defaults to `true`. The nine `facets` keys are `in_turn`, `telephonic`, `ovt`, `ovc`, `joint_working`, `not_visited`, `distributor`, `official_work` and `productive`.
- Sidebar:
  - `DayCounterTiles` shows SC, TC and PC, then OVT, TO and OVC. A tile with value 0 is muted.
  - Day start and Day end times.
  - "On field" (`elapsed_seconds`, which includes breaks) and "Working" (`working_seconds`), both formatted as `Xh MMm`.
  - "Beat worked" / "Beats worked": the beat names joined with `→`.
  - An "Off this month's list" warning, shown when the day has beats and `on_allocation` is false.
  - The check-in address, or the check-in coordinates to 5 decimals when there is no address.
- `DayTimeline`:
  - The Timeline list holds the filtered calls in punch order, numbered by `at` (or `#day_sequence` when there is no time). Each row shows the kind colour dot, a star when productive, the kind label, beat, dwell, `₹order_value` and reason. Day start and Day end rows bracket the list when the day has a check-in.
  - The "Not visited" list always shows every miss, whatever the filter. A miss is clickable only when the map is drawing a pin for it; otherwise its row says "no location on file".
- Legend filter (`TrailFilter`, local state, not in the URL): All, then the nine `TRAIL_LEGEND` chips in this order: In turn, Telephonic, OVT, OVC, Joint working, Not visited, Distributor, Official work, Productive.
  - Each chip's count comes from the server `facets` (`trailCount`). "All" counts `timeline.length + not_visited.length`.
  - `visitsInFilter` keeps every call for `all`, no calls for `not-visited`, calls with `productive` true for `productive`, and otherwise the calls whose `kind` equals the filter.
  - `missesInFilter` keeps the misses only for `all` and `not-visited`.
  - Only items with a point are drawn (`withPoint`). A telephonic call, for example, has no fix.
  - Changing the filter clears the selection.
- Selection: one `selectedId` links the timeline and the map. It holds a visit id, a miss id, or one of the reserved ids `TRAIL_START_ID` (`__day-start__`) and `TRAIL_END_ID` (`__day-end__`). Clicking a selected row again clears it, as does a click on the map or on the info window's ✕. A selection is dropped when its marker is no longer drawn.
- Map (`DayTrailMap`): it uses the Google Maps JS API directly through `useGoogleMaps`, not Leaflet.
  - Initial settings: `roadmap`, centre `22.3, 70.8`, zoom 7. POI and transit labels are hidden (`TRAIL_MAP_STYLE`) and `clickableIcons` is false. The stock map-type control is off; the shared `MapLayersControl` switches between Default, Satellite, Hybrid and Terrain.
  - The route stops are the check-in point, then `route.points` when `route.drawable` is true (otherwise none), then the check-out point. These go to `useRoadRoute`.
  - A snapped segment draws as a white 8 px casing, a `#1a73e8` 5 px line and a transparent line carrying `FORWARD_CLOSED_ARROW` arrows (offset `40px`, repeat `150px`). An unsnapped hop draws as slate (`#64748b`) dashes with grey arrows.
  - While the road route loads, the map shows "Building road route…".
  - The map fits the bounds once per drawn set, with 48 px padding. Selecting a pin pans to it, zooms in to 16 if the map is further out, and opens an `InfoWindow` with the popup portalled into it.
- Marker types. Every marker is a `markerBadge` icon, 28 px, or 38 px when selected; a selected marker goes to z-index 6.

| Marker | Icon and colour | z-index |
|---|---|---|
| Day start | green `#15803d` `Flag` badge | 5 |
| Day end | red `#b91c1c` `Goal` badge | 5 |
| Call, not productive | white badge, ring and glyph in the kind colour | 2 |
| Call, productive | amber `#d97706` `Star` badge, ring in the kind colour | 4 |
| Not visited | slate `#475569` `Ban` badge with a dashed white ring, 24 px | 3 |

- Kind colours and icons (`KIND_STYLES` in `lib/visit-kinds.ts`). The legend uses `darkColor` in dark mode; the map always uses `color`.

| Kind | Label | Colour | Icon |
|---|---|---|---|
| `in-turn` | In turn | `#0f766e` | `Footprints` |
| `telephonic` | Telephonic | `#2dd4bf` | `Phone` |
| `ovt` | OVT | `#1e3a8a` | `Signpost` |
| `ovc` | OVC | `#dc2626` | `Store` |
| `joint-working` | Joint working | `#a16207` | `Users` |
| `distributor` | Distributor | `#7c3aed` | `Warehouse` |
| `official-work` | Official work | `#db2777` | `Briefcase` |

- Popups (`trail-popup.tsx`): `VisitPopup`, `MissPopup` and `TrailEndPopup` each put a header with the app's own facts above the shared `PlacePreviewCard`.
  - `VisitPopup`: the outlet; time, kind and beat; "Productive" or "No order", with the dwell.
  - `MissPopup`: the outlet; "`stop_type` · not visited"; "Planned stop #n".
  - `TrailEndPopup`: "Punched in/out at …" and the "Punch address".
  - The place below the header comes from `usePlaceAtPoint` in `@/features/places`: POST `places.googleapis.com/v1/places:searchNearby` for the nearest place within 60 m, then the place details. Both are cached for 24 h. A popup mounts only while its bubble is open, so a lookup runs once per opened pin.
- Distance overlay ("Total km travelled"): it shows the road distance from the Routes API (`meters`, to one decimal km) only when every segment snapped. Otherwise it falls back to `toKmPrecise(total_distance_metres)`.
- Bottom note: when `route.state` is `no_day_start` or `no_mapped_points`, `routeStateNote` explains why there is no line. When there is no note and the timeline is empty, the note reads "This day hasn't happened yet" for a future date, or "No calls were punched on this day — it is marked `<status>`".
- Company switch: `useRedirectOnCompanySwitch` navigates (`replace`) to the origin's route (`/daily-summary`), or to `/journey/live-map` when there is no origin.

### Road route (Google Routes API)

`lib/road-route.ts` (`fetchRoadRoute(points)`) turns the ordered trail stops into road geometry. It calls Google's Routes API directly with `fetch`, outside `apiClient`. `hooks/use-road-route.ts` (`useRoadRoute(points, ready)`) wraps it in local React state rather than TanStack Query, so there is no query key.

- Request: POST `https://routes.googleapis.com/directions/v2:computeRoutes`.
  - Headers: `Content-Type: application/json`, `X-Goog-Api-Key: VITE_GOOGLE_MAPS_KEY`, and `X-Goog-FieldMask: routes.polyline.encodedPolyline,routes.distanceMeters`.
  - Body: { `origin`, `destination`, `intermediates`, `travelMode` `DRIVE`, `routingPreference` `TRAFFIC_UNAWARE`, `polylineQuality` `HIGH_QUALITY`, `polylineEncoding` `ENCODED_POLYLINE`, `computeAlternativeRoutes` false, `units` `METRIC` }. Each waypoint is `{ location: { latLng: { latitude, longitude } } }`.
  - `optimizeWaypointOrder` is not sent, so the stop order is kept.
- Chunking: one request takes at most 27 points (`MAX_POINTS_PER_LEG`: the origin, 25 intermediates and the destination). Longer trails are split into legs that step by 26, so each leg shares its last point with the next.
- Response: the first route's `encodedPolyline` is decoded with `google.maps.geometry.encoding.decodePath`, and its `distanceMeters` is added to the total.
  - A 200 response with no route counts as `ZERO_RESULTS`.
  - A non-OK response uses the body's `error.status`, or `HTTP_<code>` when there is none.
  - A thrown `fetch` counts as `NETWORK_ERROR`.
- Fallback per leg: when a whole leg fails, it is retried hop by hop as two-point requests, and a hop that still fails is drawn as a straight, unsnapped segment.
  - After a fatal status (`PERMISSION_DENIED`, `UNAUTHENTICATED`, `RESOURCE_EXHAUSTED` or any `HTTP_4xx`), the retries are skipped and every remaining leg is drawn straight.
  - The result is `{ segments, snapped, meters, status }`. `snapped` is true only when every segment snapped; `status` holds the first failure.
- Caching: results are kept for the session in a module-level `Map`, keyed by the points rounded to 5 decimals.
  - The hook keys its effect on the coordinate string, so a new array with the same points does not refetch.
  - It draws straight lines while the request runs, and also when fewer than 2 points exist or the Maps script is not `ready`.
  - Any thrown error falls back to straight lines.
