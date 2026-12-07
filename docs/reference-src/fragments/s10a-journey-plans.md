Journey Management is one sales incharge's month, negotiated in four one-way states: `draft → published → submitted → approved`. The admin creates an empty draft, allocates day-counts per activity and per distributor, and publishes it. The sales incharge turns the counts into dated work in the mobile app and submits it. The admin then corrects the calendar if needed and approves. The Live Map and Day Trail (next part) show how the approved month is being worked. All code is in `src/features/journey-management`. Endpoints are in `endpoints.JOURNEY_PLAN`, and query keys are under `queryKeys.journey` (root `['journey']`).

## Monthly Plans

**Monthly Plans (`/journey/plans`)**

**Purpose:** Lists one month's journey plans, one row per sales incharge, with status tabs, search, server-side sorting and paging, and creates an empty draft for one sales incharge.

**How it works:**
- Files: `routes/_authenticated/journey/plans.tsx`, `features/journey-management/pages/allocation-list-page.tsx`, `hooks/use-allocation-list.ts`, `api/use-journey-plans.ts`, `api/journey-plan-api.ts` (`fetchQueue`, `createPlan`), `components/allocation-toolbar.tsx`, `create-plan-dialog.tsx`, `flags-cell.tsx`, `month-strip.tsx`, `completion-meter.tsx`, `month-stepper.tsx`. Route guard `journey-plan:list`. The "Create plan" button renders only with `can('journey-plan:create')`. The list has no approve or publish action, no row selection and no bulk operation. Both transitions are on Plan Detail.
- State: `month` (`yyyy-MM`, default `currentMonth()`), `filters` `{ search, status }` (`status: null` is the "All" tab), `pagination` (default page size `5`, options `5`, `10`, `25`, `50` plus "All") and `sorting`, all held in React state. A change to the filters or the month resets to page 1. The month is changed with `MonthStepper`: the chevrons move one month, and the label opens a month/year grid.
- List: GET `/sales-incharge-admin/journey-plans` (`period_month`, `page`, `page_size`, `status`, `search`, `sort_by`, `sort_order`). Rows come back under `journey_plans`. `search` is debounced 300 ms and trimmed. `toQueueQuery` also supports `city`, but the screen never sets it. Query keys: `queryKeys.journey.plans(params)` (with `keepPreviousData`) for paged mode, and `queryKeys.journey.plansInfinite(params)` for "All". Only one of the two is enabled at a time. "All" fetches batches of `INFINITE_BATCH_SIZE` because the endpoint refuses `page_size=-1`.
- Sorting maps the table column to `sort_by` through `SORT_COLUMNS` (`lib/journey-metrics.ts`): `inchargeName` → `sales_incharge`, `status` → `status`, `schedulingPercentage` → `scheduling`, `completionPercentage` → `completion`, `daysAllocated` → `days_allocated`. The server sorts `status` in chain order, not alphabetically. The Distributors, Month and Flags columns cannot be sorted.
- Toolbar (`AllocationToolbar`): one tab for "All", then one per status in `PLAN_STATUS_CHAIN` order. Each tab has a `PLAN_STATUS_HINT` tooltip and no count badge (there is no summary endpoint). It also shows the `StripLegend` and a `FilterBar` with search ("Search incharge or code…"), reset and a refresh control that shows the last fetch time (`dataUpdatedAt`). The page header gives the list's `total` for the active tab.
- Columns: `#` (cleared on "All"), Actions (eye button → Plan Detail), Sales Incharge (initials avatar, name, `employeeCode · headquarter` with missing parts dropped), Status (`StatusChip`), Scheduling, Completion, Allocated (`days_allocated`), Distributors (`distributors_allocated`), Month (`MonthStrip`) and Flags (`FlagsCell`).
- Scheduling and Completion use `CompletionMeter`, which shows the server's percentage and never recomputes it. Scheduling is `days_scheduled / days_allocated`, and when `days_allocated` is 0 it shows "Nothing allocated". Completion is `days_worked / days_scheduled`, and when `days_scheduled` is 0 it shows "Not scheduled". The bar is clamped to 0–100. The colour bands come from `completionBand`: `good` from 65, `fair` from 40, `low` below that.
- `MonthStrip` draws one pillar per date from `month_strip`, grouped into Monday–Sunday weeks by `groupIntoWeeks`. The colour is the server's `label` (`DAY_LABEL_COLOR` in `lib/day-label.ts`). The number of segments is `beat_count`. An underline marks `origin: "admin"` (a date the admin corrected). The wire `label` is narrowed by `toDayLabel`, and an unknown value becomes `unscheduled`.
- `FlagsCell` shows "Clean" when a row has no flags. Otherwise it shows the flag count in a chip whose colour is the worst severity: `high` if any flag is `no_distributors_allocated`, `low` if every flag is `awaiting_schedule` or `schedule_unallocated`, and `medium` in all other cases. The tooltip lists up to 5 flags as `flagCodeLabel(code)` · distributor, city or activity name, then "+n more" and "Advisory — none of these stops the month."
- Opening a row navigates to `/journey/plan?data=` with `encryptParams({ id, inchargeId, month })`.
- Create plan opens `CreatePlanDialog`. Its sales incharge `Combobox` is `useSalesInchargeSelect()`: GET `/sales-incharge-admin/sales-incharges/options` with `status` `active`, page size 20, server search and infinite scroll. The selection clears each time the dialog opens. Confirm sends POST `/sales-incharge-admin/journey-plans` ({ `sales_incharge_id`, `period_month` }) and gets back the full plan (201, a bare `draft`). `useCreateJourneyPlan` writes the response into `queryKeys.journey.plan(id)` and invalidates `queryKeys.journey.all`. On success, the dialog closes, a toast tells the admin to allocate and publish, and the screen opens the new plan.
- A sales incharge who already has a plan for the period gets a 409 that names the existing plan. Errors here use `toastApiError`, which shows the server's message for every status, not only for a 409. On an error the dialog stays open with the selection kept.
- The empty state text depends on the filters: the active status tab, "No sales incharge matches that search.", or "No plans exist for … yet", with "create one to start" added when the user can create.

### Legacy plan-list paths (`/journey/allocations`, `/journey/approvals`)

Both routes have only a `beforeLoad` that throws `redirect({ to: '/journey/plans', replace: true })`. Neither has a permission check of its own, because the target route runs `journey-plan:list`. Neither path appears in the sidebar. `routes/_authenticated/journey/route.tsx` is a plain `Outlet` layout for the `/journey` segment.

### Plan flags

Flags are produced by the server and sent with every list row and plan (`flags[]`: `code`, `blocking`, `date`, `distributor_id`/`_name`, `city_id`/`_name`, `activity_id`/`_name`, `beat_id`/`_name`, `facts`). `toFlags` keeps the server's order and reads `blocking` as `false` when it is absent. No flag blocks a transition. The client supplies only the wording (`flagCodeLabel` in `lib/journey-metrics.ts` for the list, `labelOf` in `lib/plan-flags.ts` for the detail), the category and the severity. A code that is not in the table is shown with its underscores replaced by spaces, and its severity is `medium`.

| `code` | List label | Category | Severity | Detail wording uses |
|---|---|---|---|---|
| `no_distributors_allocated` | No distributors allocated | `allocation` | `high` | fixed sentence |
| `allocation_over_month` | Allocation exceeds the month | `allocation` | `medium` | `facts.days_count`/`allocated`, `facts.total_days` |
| `schedule_mismatch` | Schedule does not match the counts | `schedule` | `medium` | bucket name, `facts.days_scheduled`/`scheduled` vs `days_count`/`allocated` |
| `schedule_unallocated` | Scheduled outside the allocation | `schedule` | `low` | `date` |
| `distributor_without_beats` | Allocated distributor has no beats | `master-data` | `medium` | bucket name |
| `beat_outside_distributor` | Beat no longer serves its distributor | `master-data` | `medium` | `beat_name`, `date`, `distributor_name`, `facts.outlet_count` |
| `activity_not_allocatable` | Activity not allocatable | `schedule` | `medium` | `activity_name`, `date` |
| `awaiting_schedule` | Awaiting the sales incharge's schedule | `schedule` | `low` | fixed sentence |

`planIssues(plan)` turns the flags into `PlanIssue` rows sorted `high` → `medium` → `low`. A row with a `date` carries `day` (the day of the month), so it can link to that date in the schedule.

## Plan Detail

**Plan Detail (`/journey/plan`)**

**Purpose:** Shows one sales incharge's month and lets the admin edit its allocation (day-counts), correct its schedule, and publish or approve it.

**How it works:**
- Files: `routes/_authenticated/journey/plan.tsx`, `features/journey-management/pages/journey-plan-page.tsx`, `hooks/use-journey-plan.ts`, `api/use-journey-plan-detail.ts`, `api/journey-plan-api.ts`, `components/allocation-editor.tsx`, `bucket-date-picker.tsx`, `schedule-table.tsx`, `day-beat-dialog.tsx`, `plan-stat-rail.tsx`, `plan-issue-list.tsx`, `plan-notice.tsx`. The libraries are described below.
- Permissions: the route guard is `journey-plan:read`. `useCan()` checks `journey-plan:update` (both editors), `journey-plan:approve` (both Publish and Approve), and `journey-plan-agent:use` (the assistant). Without `journey-plan:update`, the screen shows "You have read-only access…". The calendar's activity list needs `activity:list` and its beat pool needs `beat:list`. Each of those reads is skipped when the key is missing.
- `?data=` carries `{ id?, inchargeId?, month? }`, and `month` defaults to `currentMonth()`. GET `/sales-incharge-admin/journey-plans/reps` (`period_month`) returns `sales_incharges[]` (`sales_incharge_id`, name, code, `journey_plan_id`, `status`), stored under `queryKeys.journey.reps(month)`. The current rep is found by `inchargeId`, then by `id`, then by taking the first entry. The plan id is `params.id`, or else the rep's `journey_plan_id`.
- GET `/sales-incharge-admin/journey-plans/{id}` → `toPlanDetail` (`queryKeys.journey.plan(id)`). The mapper sorts entries and beats by `sequence`, sorts `scheduled_dates`, and treats `origin` as `admin` only when the wire value is exactly `admin` (anything else becomes `rep`). It reads `can_publish` and `can_approve` as booleans and does not recompute them.
- Screen states: if the plan or reps read fails, the page renders `RouteError` with a retry that refetches both. When no plan exists for (incharge, month), it shows the identity bar and "No plan for this month". The identity bar is the sales incharge `Combobox`, built from the reps list, plus the last known incharge so that a month with no plans still shows the name. It also has `MonthStepper`. While loading, the page shows `PlanSkeleton`, and the identity bar becomes usable as soon as the reps list arrives.
- Switching the incharge or the month calls `open()`. It drops both drafts, the notice and the open beat dialog, then navigates `replace` to `/journey/plan?data=…`. A month step sends `inchargeId` without an `id`, so the plan is found again from the new month's reps list.
- Header (sticky): avatar, incharge picker, `StatusChip`, chips for employee code and headquarter, and one timestamp chip. That chip shows the latest of `approved_at`, `submitted_at`, `published_at` and `generated_at` with a matching label ("Approved", "Submitted by the sales incharge", "Published", or "Drafted by the `manual`/`import`"). The month stepper sits next to it. The page measures the header's height and passes it to the schedule table's sticky header as `--plan-header-h`.
- `PlanStatRail` shows the server's numbers only. In `draft` and `published` it leads with Scheduling, and in `submitted` and `approved` with Completion (`unscheduledIsAProblem`). The cells are Days scheduled `days_scheduled / days_allocated` (adding "N activities" when `entries_scheduled` is different), Days worked, and Allocation (`+N days` in red when `allocation_variance > 0`, otherwise `days_allocated / total_days`). The percentage colours use `COMPLETION_GOOD` 70 and `COMPLETION_FAIR` 40.
- Notices: a dismissible notice from the last save, a fixed `PLAN_STATUS_HINT[status]` line, and the read-only line. `PlanIssueList` shows `planIssues(plan)` under "Worth a look · advisory only" with a category chip. Clicking a row that has a date, or pressing Enter or Space on it, sets `focusedDay`, and the schedule table scrolls to that date (`dayRowId`).
- Other reads: GET `/sales-incharge-admin/journey-plans/allocation-options` (`sales_incharge_id`, `period_month`), stored under `queryKeys.journey.allocationOptions(inchargeId, month)` with `staleTime` 2 min. It runs only while either editor is editable and needs no plan. It returns `total_days`, `activities[]` (`activity_id`, `code`, `name`, `is_working_day`, `requires_distributors`) and `distributors[]` (with `beat_count` and `outlet_count`). These two lists are the whitelist the allocation save checks, and anything not in them gets a 400. The response's `cities` list is dropped.
- Calendar reads: GET `/sales-incharge-admin/activities` (`page_size` 100, `queryKeys.journey.activities()`, `staleTime` 10 min), mapped to `requiresBeat`, `requiresDistributors`, `working`, `coverage`, and `platform` (`company_id == null`). GET `/sales-incharge-admin/sales-incharges/{id}/beats` (`page_size` 100, `queryKeys.beatAllocation.allocated(id, { pageSize: 100 })`, `staleTime` 5 min) returns each beat with its `distributorIds`. Both run only while the schedule is editable.
- City reads: `useCitySelect(undefined, { alwaysEnabled: true })`, which is GET `/sales-incharge-admin/cities` paged 50, `sort_by=name`, `sort_order=asc`, with server search. City ids the plan already names are added to the options under the server's names.
- Allocation editor (`AllocationEditor`): a running total `allocated / total_days days`, followed by "· N left to him" or "· N over" (red). It has two `BucketPanel`s:
  - **Activity Days** rows are keyed by `bucketKey` = `activityId|cityId`. Only activities whose code passes `takesCity` (`distributor_search`) show a city picker over the full city master, and a city already used by another row of the same activity is removed from that picker. Activities flagged `requires_distributors` show distributor chips plus an "add" picker, built from `allocation-options.distributors`. Every activity row has an optional date picker.
  - **Distributor Days** rows have one bucket per distributor, show the beats, outlets and city, and have no dates.
  - Adding a row starts it at `daysCount: 1` with no city. An activity that already has a row without a city cannot be added again. A distributor that already has a row is not offered again.
  - `DayCountInput` caps the value at `total_days` as it is typed and floors it at 1 on blur. Lowering a count trims pinned dates from the end until they fit.
  - A row's "N scheduled" uses the live count from the calendar draft (`scheduledByBucket`) when one is available, otherwise the saved `days_scheduled`. A count lower than the scheduled number is highlighted.
- `BucketDatePicker` covers only the plan's month and needs no paging. Past dates (`date < todayISO()`) cannot be changed, and neither can dates in `lockedDates` or dates pinned by another bucket (`takenDates`, one fixed activity per date). Picking stops at `daysCount`, and that limit includes the dates the sales incharge already holds. Clicking a pinned date unpins it. When the calendar is editable, `onToggle` is passed in (`toggleBucketDate`), and a click adds or removes an entry in the schedule draft instead of pinning. When it is not editable, the only thing a click can do is add a pin to `dates`.
- Save allocation (shown only when editable and changed). PATCH `/sales-incharge-admin/journey-plans/{id}` ({ `activity_allocations`: [{ `activity_id`, `city_id`?, `distributor_ids`?, `dates`?, `days_count` }], `distributor_allocations`: [{ `distributor_id`, `days_count` }] }).
  - `city_id`, `distributor_ids` and `dates` are sent only when present. Both arrays replace the saved buckets in full.
  - The client checks the rules below first. A failed check stops the save, shows a toast and calls `focusFirstInvalidField('allocation')`.
  - On success, `useSaveAllocation` writes the response into `queryKeys.journey.plan(id)`, invalidates `queryKeys.journey.plans()`, clears the draft, and shows "Allocation saved."
  - A notice follows when the response carries `schedule_mismatch`, or when `allocation_variance > 0`.
  - The server returns 409 once the plan is `approved`. The editor is read-only then, with the reason "This month is approved, so the counts are frozen…".
- Schedule correction (`ScheduleTable`, a hand-built table, not `DataTable`):
  - Rows come from the live strip (`liveStrip`), one row per entry. The columns are Date, State, Activity, Distributor / City, Beats, and an actions column.
  - The schedule is editable only in `submitted` and `approved` with `journey-plan:update`. A locked date (`isLocked`: `locked` or `locked_at`) is read-only for every entry on it.
  - Each editable unlocked date ends with a blank `ActivitySelect` ("Add activity" / "Not scheduled"). Its options come from the full activity master, with working activities first and non-working ones marked "Not working". Choosing an activity sets the entry's shape:
    - With `requires_beat`, the entry has a distributor and beats, and the city is derived on the server.
    - Without it, the entry has no distributor and no beats, and only `distributor_search` takes a city.
    - With `requires_distributors`, the entry also has an ordered list of distributors to visit, chosen from every distributor in `allocation-options`.
  - Changing an entry's distributor clears its beats. Beats are edited in `DayBeatDialog`. Its pool is the incharge's allocated beats that serve that entry's distributor. The chosen list is ordered, can be moved up and down, has no length limit, and has a name search.
  - The title bar shows "N / M dated", "N activities" (entries in the draft plus pinned entries), "N blank" (only from `submitted` on), "N missed", and an ownership line for the current status.
  - Entries pinned from an allocation bucket's `dates` are rendered from `plan.days` and never put in the draft. They are always read-only. When the allocation draft drops their pin, they are marked as going (`unpinnedDates`).
  - Rows that have unsaved work show a pending marker: `schedule`, or `pin` for an unsaved pin change.
- Save corrections. PATCH `/sales-incharge-admin/journey-plans/{id}/schedule` ({ `days`: [{ `date`, `entries`: [{ `activity_id`, `distributor_ids`?, `distributor_id`?, `city_id`?, `beat_ids`?, `joint_working_sales_incharge_id`?, `reason`? }] }] }).
  - The body replaces the whole month: days sorted by date, entries with no activity dropped, and dates with no entries left out. A date that is left out is deleted.
  - Each optional key is sent only when it has a value. Locked dates are still sent, and the server skips them.
  - On success the response is written into the cache. Every sent date whose entry count or activity ids differ from the response is listed in a notice as kept for history.
  - The server returns 409 on a `draft` or `published` plan.
- Publish appears only in `draft` and only with `journey-plan:approve`. It is disabled while busy, when `can_publish` is false, when `allocation_variance > 0`, or when the allocation draft has unsaved changes. POST `/sales-incharge-admin/journey-plans/{id}/publish` ({}) returns a receipt ({ `journey_plan_id`, `status`, `days_allocated`, `days_scheduled`, `entries_scheduled` }), and the toast names `days_allocated`. The server's only condition for publishing is at least one bucket.
- Approve appears only in `submitted`. It is disabled while busy, when `can_approve` is false, or when the schedule draft has unsaved changes. POST `/sales-incharge-admin/journey-plans/{id}/approve` ({}) returns the same receipt. The counts are not checked again. There is no reject, send-back or unpublish.
- Both transitions invalidate `queryKeys.journey.plan(id)`, `plans()` and `all`, and report errors through `toastApiError`. Save errors go through `planErrorHint` first (table below), then fall back to `toastApiError`.
- Footer bar (sticky, shown only when there is an action): Save allocation / Discard counts, Save corrections / Discard corrections, Publish to sales incharge, Approve, and "Unsaved: N buckets, N dated days." The two Save buttons stay clickable when the draft is invalid, so that clicking one scrolls to the field at fault. Their tooltips state the first failing rule.
- `AgentPanel` ("Ask for a change") is mounted with `open={agentOpen && canUseAgent}`. `agentOpen` starts `false`, and nothing on the page sets it to `true`. See the Plan assistant section below.

### Plan lifecycle (`lib/plan-status.ts`)

`toPlanStatus` reads an unknown wire status as `draft`. The predicates below decide which controls the screen offers. Whether a transition will succeed is decided only by the server's `can_publish` and `can_approve`.

| Status | Schedule owner (`scheduleOwner`) | `canEditAllocation` | `canEditSchedule` | Transition offered | `unscheduledIsAProblem` |
|---|---|---|---|---|---|
| `draft` | `nobody` | yes | no (409) | Publish (`isPublishable`) | no |
| `published` | `rep` | yes | no (409) | none | no |
| `submitted` | `admin` | yes | yes | Approve (`isApprovable`) | yes |
| `approved` | `admin` | no (409) | yes | none | yes |

### Client-side save rules

The rules are checked in this order in `submitAllocation` and `submitSchedule` (`hooks/use-journey-plan.ts`). The editor marks the field at fault with `data-invalid-field` inside a `data-invalid-scope` root (`lib/invalid-field.ts`), and `focusFirstInvalidField(scope)` scrolls to it and focuses it.

| Rule | Source | Applies to | Server counterpart |
|---|---|---|---|
| Activity days + distributor days must not exceed `total_days` (`draftOverBy`) | draft totals vs `allocation-options.total_days` (fallback `progress.total_days`) | Save allocation | none (server raises `allocation_over_month` instead) |
| Every bucket has `days_count ≥ 1` (`bucketsMissingDays`) | both bucket sets | Save allocation | none |
| A `distributor_search` bucket names a city (`bucketsMissingCity`) | `takesCity(code)` | Save allocation | none (client-only rule) |
| An activity with `requires_distributors` names at least one distributor (`bucketsMissingDistributors`) | `allocation-options.activities` | Save allocation | `JOURNEY_PLAN_ACTIVITY_DISTRIBUTORS_REQUIRED` |
| Saved `allocation_variance` must be 0 (`savedOverBy`) | plan progress | Publish | server checks only "one bucket" |
| An entry whose activity has `requires_beat` names a distributor (`datesMissingDistributor`) | activity master | Save corrections (toast lists up to 3 dates) | `JOURNEY_PLAN_DISTRIBUTOR_REQUIRED` |

### Error codes (`lib/plan-errors.ts`)

`planErrorHint(error, activityName)` reads the `ApiError` code (`errorCode`) and `details` (`activity_id`, `code`, `activity_code`, `date`, `days_count`, `date_count`, `period_month`, `distributor_ids`). It returns a sentence that names the row at fault. `activity_id` is resolved to a name through allocation-options, then the plan's buckets, then the activity master. For any other code it returns `null`.

| Code | Hint names |
|---|---|
| `JOURNEY_PLAN_ACTIVITY_DISTRIBUTORS_REQUIRED` | the activity, which must name a distributor |
| `JOURNEY_PLAN_ACTIVITY_DISTRIBUTORS_NOT_ALLOWED` | the activity, which does not take distributors |
| `JOURNEY_PLAN_DISTRIBUTOR_NOT_REACHABLE` | a distributor no beat of his serves |
| `JOURNEY_PLAN_FIXED_DATES_EXCEED_COUNT` | the bucket, `date_count` vs `days_count` |
| `JOURNEY_PLAN_DATE_OUT_OF_PERIOD` | the date and `period_month` |
| `JOURNEY_PLAN_DAY_LOCKED` | the date, already worked |
| `JOURNEY_PLAN_DUPLICATE_FIXED_DATE` | the date, pinned twice for one activity |
| `JOURNEY_PLAN_DISTRIBUTOR_REQUIRED` | the activity and date with no distributor |
| `JOURNEY_PLAN_VISIT_DISTRIBUTORS_REQUIRED` | the date whose visit names nobody |
| `JOURNEY_PLAN_VISIT_DISTRIBUTORS_NOT_ALLOWED` | the date whose work takes no visit targets |
| `JOURNEY_PLAN_ENTRY_PINNED` | the date that holds pinned work (pinned entries are never sent) |

### Charging and the live strip

These are pure functions shared by both editors.

- `chargeResolver(activityBuckets)` (`lib/scheduled-days.ts`) decides which bucket pays for an entry:
  - An entry with no activity is charged to nothing.
  - An entry with a `distributorId` is charged to that distributor bucket.
  - Any other entry is charged to the activity bucket keyed `activityId|cityId`. If no bucket has that key, it falls back to the activity's only bucket, or to its own key when the activity is split across cities.
- `scheduledDays(entries, buckets)` counts entries (not dates) per bucket and records the distinct dates behind each count. `scheduledByBucket` runs it over the schedule draft plus the plan's pinned entries, leaving out pins in `unpinnedDates`.
- `ensureActivityBucket` runs when the admin dates an allocatable activity that no bucket pays for. It adds a `daysCount: 1` activity bucket to the allocation draft. A bucket added on this screen grows to match its dated days. A bucket the server returned is never changed.
- `liveStrip(strip, draft, pinnedDates, allocationDates)` (`lib/live-strip.ts`) relabels only `planned` and `unscheduled` dates, using the draft's entries and the pins. It never changes `worked`, `missed` or `holiday`. It sets `pending` to `schedule` or `pin` for the unsaved-change marker.
- `dirty` is a structural comparison against the server state, not a flag. `sameBuckets` compares by `bucketKey` with the distributor and date sets unordered. `sameSchedule` compares entries in order, and their beat and visit-distributor lists in order.

### Plan assistant

`AgentPanel` (`components/agent-panel.tsx`, `hooks/use-agent-chat.ts`, `api/agent-api.ts`) is a `Sheet` that holds a conversation with the server-side planning agent for one plan.

- While the panel is open, the hook connects the shared socket and loads GET `/sales-incharge-admin/journey-plans/{id}/agent` (`queryKeys.journey.agent(planId)`). The response holds `conversation_id`, `room`, `event`, `enabled` and `messages`, and the GET also grants access to the socket room.
- The hook then emits `journey-plan-agent:join` ({ `conversation_id` }) and checks the acknowledgement. It repeats the GET and the join on every reconnect, and emits `journey-plan-agent:leave` on cleanup.
- Sending is POST `/sales-incharge-admin/journey-plans/{id}/agent/messages` ({ `message` }), trimmed and capped at 1000 characters. The server answers 202.
- Replies arrive as `journey-plan-agent` frames: `turn_started`, `text_delta`, `thinking_started`, `tool_started`, `tool_finished`, `plan_changed`, `turn_finished` and `turn_failed`.
  - `plan_changed` invalidates `queryKeys.journey.plan(id)` and `plans()`.
  - `turn_failed` shows a toast with the `agentError` headline.
  - A turn that sends no closing frame releases the composer after 180 s.
- The composer is disabled while a turn is running, when `enabled` is false, or when there is no plan id.
