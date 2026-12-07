The Dashboard is the landing screen: `/` and every successful sign-in redirect here. At present it is a placeholder. It shows no data and makes no API call.

**Dashboard (`/dashboard`)**

**Purpose:** Placeholder landing page for the planned KPI dashboard.

**How it works:**
- Files: route `routes/_authenticated/dashboard.tsx` (no `requirePermission`; the sidebar item has no `permission`, so every signed-in admin sees it), page `features/dashboard/pages/dashboard-page.tsx`. The feature's `index.ts` exports only `DashboardPage`.
- The page renders the shared `ComingSoon` component (`src/components/common/coming-soon.tsx`) with the title "Coming Soon", the default eyebrow "Something great is on the way" and the description "The Dashboard is being crafted — live KPIs, sales trends, team performance and AI insights will land here shortly."
- No backend endpoint exists in `src/lib/endpoints.ts` for dashboard data.

**Unused scaffolding in `features/dashboard`**

The feature also contains code that nothing renders. It is all mock data:
- `api/use-dashboard.ts` defines `useDashboardKpis`, `useDailySales(date?)`, `useZoneSales`, `useTeamPerformance` and `useAiAnalytics`. Each returns a hard-coded constant (`KPIS`, `DAILY_SALES`, `ZONE_SALES`, `TEAM_PERF`, `AI_INSIGHTS`) through `mockDelay` (`src/lib/utils.ts`, a 400 ms `setTimeout`). Query keys come from `queryKeys.dashboard` (`kpis`, `dailySales(date ?? 'today')`, `teamPerformance`, `aiAnalytics`), except `useZoneSales`, which builds `[...queryKeys.dashboard.all, 'zone-sales']` inline. `queryKeys.dashboard` also declares `targetVsAchievement` and `attendanceSummary`, which no hook uses.
- `types/index.ts` defines `DashboardKpis`, `SalesPoint` (`label`, `primary`, `secondary`), `ZoneSales`, `TeamPerformanceRow` and `AiInsight` (`tone` `positive` | `warning` | `neutral`).
- `components/ai-insights.tsx` (`AiInsights`) is an "AI Analytics" card that lists `useAiAnalytics()` items with a tone icon. It is not imported anywhere.
