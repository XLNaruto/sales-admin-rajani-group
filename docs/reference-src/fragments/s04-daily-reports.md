Daily Reports shows each sales incharge's morning or evening field report for one date in the selected company. It is read-only: the backend computes every figure, and the only value the client derives is PC ÷ TC productivity on the detail screen. The list and the detail share the layout route `src/routes/_authenticated/daily-reports/route.tsx`, guarded by `requirePermission(…, 'daily-report:read')` (`DAILY_REPORT_PERMISSION`). That key is separate from `daily-summary:read`, also acts as the sidebar grant, and there is no `:list` key. Both screens keep their state in the `?data=` param. They reuse `todayIST` and `timeIST` from the daily-summary feature's `index.ts`.

**Daily Reports (`/daily-reports`)**

**Purpose:** Lists every active rep's morning or evening report for one date, including reps who filed none, with kind, date, status and search filters.

**How it works:**
- Files: `features/daily-reports/pages/daily-reports-page.tsx`, state in `hooks/use-daily-reports-screen.ts`, query hook `useDailyReports` in `api/use-daily-reports.ts`, fetcher `fetchDailyReports` in `api/daily-reports-api.ts`, schemas in `schemas.ts`, helpers in `lib/daily-report-format.ts`.
- The `?data=` token carries `{ kind, date, status, search, page, pageSize }`. Every change rewrites it with `replace: true`, and every change except paging sends the list back to page 1. Defaults: `kind` `evening`, `date` = today in IST (also used for a future date), `status` `all` (omitted from the token), `page` 1, `pageSize` 20 (allowed 20, 50 and 100).
- List: GET `/sales-incharge-admin/daily-reports` (`kind`, `date`, `search`, `has_report`, `page`, `page_size`). The server sorts by rep name. An empty `search` is omitted. `has_report` comes from `toHasReport(status)`: Reported → `true`, Not reported → `false`, All → omitted. Rows arrive under `daily_reports`, each with `report` set to `null` when the rep has no report. Query key: `queryKeys.dailyReports.list(params)`, with `keepPreviousData`.
- Controls: a `DayStepper` capped at today, Evening and Morning tabs (`DAILY_REPORT_KINDS`, Evening first), and a `FilterBar` with a search box (300 ms debounce, trimmed, at most 200 characters) and a Status facet (All, Reported, Not reported). Reset clears the search and the status. Kind and date stay as they are.
- Columns: Sales Incharge (pinned, with the employee code below the name), Centre (`centres` names joined with ` / `), Market Route (`market_routes` names joined with `, `, truncated with a hover hint), Start, Close, Target ₹, Retailing ₹, Order to Company ₹, SC, TC, PC, NC and Status. Times are in IST.
- The three money columns use `formatRupees` (`en-IN` INR currency, two decimals), with `formatKg` as a second line when `kg` is not zero. Close shows "In progress" when `close_time` is null.
- For a row with no report, the text columns show "N/A" and the number columns show a muted `0`.
- Status (`ReportStatusBadge`):
  - No report: "No morning report" for a morning report (`noReportLabel`), "Not reported" for an evening one.
  - `is_closed` false: "In progress".
  - Otherwise: "Closed".
- Clicking a row opens its report (`isRowClickable` is true only when `report !== null`). It navigates with a history push to `/daily-reports/detail?data=` with `{ id, kind, date, name, code, backData }`, where `backData` is this list's own token.
- A `403` with `COMPANY_NOT_SELECTED` opens the company picker. Any other 403 renders `Forbidden`. A load error is shown in the table's empty state.

### Daily Report

**Daily Report (`/daily-reports/detail`)**

**Purpose:** Shows one rep's full morning or evening report for one date: where they worked, the call counters, each division's figures in every unit, and the visit remarks.

**How it works:**
- Files: `features/daily-reports/pages/daily-report-detail-page.tsx`, state in `hooks/use-daily-report-detail.ts`, query hook `useRepDailyReport`, fetcher `fetchRepDailyReport`, schema `repDailyReportSchema`, components `components/report-counter-tiles.tsx`, `division-measures.tsx` and `remarks-list.tsx`. The screen title comes from `extraTitles` ("Daily Report").
- The token carries `{ id, kind, date, name, code, backData }`. Defaults: `kind` `evening`, and `date` = today in IST (also used for a future date).
- Data: GET `/sales-incharge-admin/daily-reports/:salesInchargeId/:kind` (`date`). Query key: `queryKeys.dailyReports.detail(id, kind, date)`. The query stays idle without an `id`. It deliberately has no `placeholderData`, so switching kinds never shows the other kind's figures.
- The header shows "<Kind> Report · EEE, dd MMM yyyy" (`reportDateLabel`), the rep's name and employee code (from the response, or from the token while loading or on a 404), Evening and Morning tabs, and a Back link to `/daily-reports` that passes `backData` as `?data=`. Switching tabs rewrites only `kind` in the token, with `replace: true`. The screen has no date control.
- 404 handling:
  - Code `SALES_INCHARGE_NOT_FOUND`, or no `id` in the token: the empty state "This sales incharge isn't in the selected company" with the Back link, and the tabs are hidden.
  - `DAILY_REPORT_NOT_FOUND` or a 404 with no code: "No <kind> report for this date". For a morning report the empty state explains that there was no check-in, or that the first check-in was at or after 12:00 PM.
  - Any other error: "Couldn't load this report" with Try again. The 403 handling matches the list.
- Facts card: Centre (`centres` joined with ` / `), Market Route (`market_routes`), Deal Person (`deal_persons`, distributor names), Start and Close (IST). Close shows the time when it is present, an "In progress" badge when `is_closed` is false, and "N/A" when the report is closed but has no time.
- Counter tiles (`ReportCounterTiles`): SC, TC, PC and NC, where a zero tile is muted, plus Productivity from `productivity(counters)`. Productivity is `round(pc / tc × 1000) / 10` (a percentage to one decimal), or "—" when `tc` is 0.
- One `DivisionMeasures` table per item in `divisions` (`company_id`, `company_name`, otherwise "Selected company"), with Target, Retailing and Order to Company columns. `measureRows` builds the rows:
  - "Amount ₹", always shown, formatted with `formatRupees`.
  - "Kg" and "Pieces", each shown only when non-zero in at least one of the three columns.
  - One row per pack name in the union of the three `packs` arrays, sorted with `localeCompare`. A pack missing from a column reads `0`.
  - Quantities are formatted with `formatQuantity` (`en-IN`, at most two decimals).
- Remarks (`RemarksList`) are shown in the order the server sends them, keyed by `visit_id`. Each remark shows:
  - The party name, or "Retailer #id" / "Distributor #id" when there is no name.
  - A party-type badge and the check-in time.
  - `description`, and `notes` when `is_notes_in_audio` is false.
  - A "No order: <reason>" badge. `toNoOrderReason` maps `shop_closed`, `stock_unavailable`, `owner_absent` and `payment_issue` to their labels and any other value to `other`.
  - For an audio note, the `notes` value is a storage key and is not rendered. An "Audio note" chip appears instead.
