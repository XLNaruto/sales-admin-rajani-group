Retailer Analytics is a read-only reporting screen over the retailer base: sales by territory and product, lifecycle tags, and beat-wise or city-wise retailer lists. It makes no API calls. Every number comes from a seeded in-memory demo dataset, and the page header shows a "Demo data" badge. `api/analytics-api.ts` is the only file that reads that dataset, so the reporting endpoints, once they exist, replace the bodies of its functions and nothing above the hooks changes. No reporting endpoint is defined in `src/lib/endpoints.ts`.

**Retailer Analytics (`/retailers/analytics`)**

**Purpose:** Shows retailer sales, lifecycle tags and outlet lists for one shared filter set, in three tabs.

**How it works:**
- Files: route `routes/_authenticated/retailers/analytics.tsx`, page `features/retailer-analytics/pages/retailer-analytics-page.tsx`, filters `hooks/use-analytics-filters.ts` and `components/analytics-toolbar.tsx`, panels `components/sales-panel.tsx`, `components/tags-panel.tsx`, `components/retailer-list-panel.tsx`, `components/growth-pill.tsx`, data `api/analytics-api.ts` + `api/use-retailer-analytics.ts`, rules `lib/retailer-tags.ts`, dataset `lib/demo-data.ts`, labels `lib/date-labels.ts`.
- Permissions: route guard `retailer-master:list`, the same key as the retailer list. The screen has no `useCan` checks.
- Tabs: Sales (default), Retailer Tags, Retailer List (`Tabs`, local state). The filter set lives in `useAnalyticsFilters` above the tabs, so switching tabs keeps it; each panel keeps its own grouping state.
- Filters (`FilterBar`, no search box): Period (`this-month` default, `last-month`, `last-3-months`, `ytd`; clearing it returns to `this-month`), Zone, District, City, Beat, Product (each `all` when unset). The geography options come from the dataset and cascade: a zone narrows the districts, a district (or zone) narrows the cities, a city (or the visible cities) narrows the beats. Changing a level resets every level below it to `all`. Reset restores the defaults.
- Refresh: invalidates `queryKeys.retailerAnalytics.all` and stamps the time shown beside the button. The spinner follows `useIsFetching` on that key, so any analytics query in flight spins it.
- Data hooks, all with `placeholderData: keepPreviousData`, and with the whole filter set in the key: `useAnalyticsSummary` → `retailerAnalytics.summary(filters)`, `useDimensionSales` → `dimensionSales(dimension, filters)`, `useTagSummary` → `tagSummary(filters)`, `useTaggedRetailers` → `tagged(tag, filters)`, `useRetailerListGroups` → `listGroups(dimension, filters)`, `useGroupRetailers` → `groupRetailers(dimension, groupId, filters)` (disabled until a group is selected). Each `fetch*` function resolves after `mockDelay` (400 ms).
- Filtering (`applyFilters`): zone, district, city and beat match the outlet's ids; a product filter keeps only outlets with sales of that product. A retailer's sales (`salesOf`) are its total or, with a product filter, that product's share, multiplied by a period weight (`this-month` 1, `last-month` 0.92, `last-3-months` 2.8, `ytd` 7.4) and rounded. The previous-period figure uses the same weight on the previous sales.

**Sales tab**

- KPI cards (`StatCard`) from the summary:
  - Total Sales: `formatCurrency(totalSales)`, with a delta of `(totalSales − prevTotalSales) / prevTotalSales × 100`, omitted when the previous total is 0.
  - Billed Retailers: `billed / total`; hint is coverage `billedRetailers / totalRetailers`.
  - Productive Visits: `productiveVisits / visits` as a percent.
  - Avg / Billed Retailer: `totalSales / billedRetailers`, rounded.
  - "Billed" means the outlet's period sales are above 0.
- "Sales by" switcher: Zone (default), District, City, Beat, Product. Geography rows sum each bucket's retailers, billed retailers, visits, productive visits, sales and previous sales, with the parent level as a sub-label (district → zone, city → district, beat → city). Product rows count only outlets that bought the product, so the column reads "Buying Outlets" and Billed equals it. Rows are sorted by sales, descending.
- Chart: `ComparisonBarChart` of the top 10 rows (`CHART_LIMIT`), series Current (`sales`) and Previous (`prevSales`), height 300.
- Table (client-side, page size 10, options 10 / 25 / 50): #, name, Retailers, Billed (`billed / retailers` and coverage %), Productive Visits (`productive / visits`, tinted emerald at 60 % or more, amber at 35 % or more, rose below), Sales, Growth, Contribution (`ShareBar` of `sales / sum of rows' sales`).
- `GrowthPill`: `(current − previous) / previous × 100` to one decimal; under 0.05 % in either direction counts as flat. With a previous value of 0 it shows "New" when current is above 0, otherwise "—".

**Retailer Tags tab**

- Six tag cards in `TAG_ORDER` (New Call, Active Call, To Be Dormant, Dormant, No Order, Never Visited), each with its count, `share` (count / filtered retailers × 100, one decimal) and the rule text from `TAG_META`. Clicking a card selects that tag and clicking it again clears it; "Clear tag filter" does the same. A `DonutChart` (height 300) shows the tags with a count above 0.
- The table lists `useTaggedRetailers(filters, selected)` (`all` when nothing is selected), sorted by sales: #, Retailer (name and code), Tag, Beat / City (beat, then city · zone), Activated, Last Visit, Last Order, Sales ("—" when 0). Last Visit and Last Order show `timeSince` ("Today", "Yesterday", "N days ago", "N months ago" in 30-day months, "Never") plus the date. They turn rose at 3 months (visit) and 2 months (order), measured in 30-day months. Dates use `en-IN` `dd MMM yyyy`.

**Retailer List tab**

- "Group by" Beat (default) or City. The left rail lists groups sorted by retailer count: name, parent (the city for a beat, the district for a city), retailer count, active count and compact sales ("no sales" when 0). "Active" counts outlets tagged `active-call` or `new-call`.
- The first group is selected automatically, and the selection is re-pointed to the first group whenever the selected one disappears after a filter or grouping change.
- The right side shows the group's summary line and a table of its retailers, sorted by sales: #, Retailer, Owner (name and mobile), City (when grouped by beat) or Beat (when grouped by city), Tag, Activated, Last Order (`timeSince`), Sales.

**Tag rules (`lib/retailer-tags.ts`)**

`resolveRetailerTag({ activationDate, lastVisitDate?, lastOrderDate?, asOf? })` is a pure function exported from the feature's `index.ts`. It uses `monthsBetween(from, to)`, which counts whole calendar months and subtracts one when the day of month has not yet come round. The rules are checked in this order, and the first match wins:

| Order | Condition | Tag |
|---|---|---|
| 1 | months since activation < 1 | `new-call` |
| 2 | months since last visit ≥ 3, or never visited | `never-visited` |
| 3 | no `lastOrderDate` | `no-order` |
| 4 | months since last order ≥ 3 | `dormant` |
| 5 | months since last order ≥ 2 | `to-be-dormant` |
| 6 | otherwise | `active-call` |

**Demo dataset (`lib/demo-data.ts`)**

`DEMO_RETAILERS` is built once at module load from a mulberry32 PRNG with seed `20260813`, so it is the same on every load. The fixed geography has 4 zones (North Gujarat, South Gujarat, Saurashtra, Kutch), their districts, cities and beats, and every beat gets 6 to 13 outlets. Dates are generated relative to the current day, and each outlet's tag comes from `resolveRetailerTag`. Sales of ₹8,000 to ₹1,00,000 are given only to outlets with productive visits, and are split across 1 to 4 of the six `PRODUCTS`. The filter options (`ZONES`, `DISTRICTS`, `CITIES`, `BEATS`, `PRODUCTS`) and the parent maps (`DISTRICT_ZONE`, `CITY_DISTRICT`, `BEAT_CITY`) are exported from the same file.
