/**
 * Centralized query-key factory. Every TanStack Query key in the app is
 * defined here — no feature declares keys inline. Keys are `as const` so
 * they infer as readonly tuples for stable cache identity.
 */
export const queryKeys = {
  config: {
    all: ['config'] as const,
    app: () => [...queryKeys.config.all, 'app'] as const,
  },
  profile: {
    all: ['profile'] as const,
    me: () => [...queryKeys.profile.all, 'me'] as const,
  },
  /** Permission keys the current user holds — drives menu/button visibility. */
  permissions: {
    all: ['permissions'] as const,
    list: () => [...queryKeys.permissions.all, 'list'] as const,
  },
  company: {
    all: ['company'] as const,
    /** GET /me/companies — the caller's tenants + the active selection. */
    list: () => [...queryKeys.company.all, 'list'] as const,
  },
  productDivisions: {
    all: ['product-divisions'] as const,
    /** GET /product-divisions — every page, unfiltered. */
    list: () => [...queryKeys.productDivisions.all, 'list'] as const,
  },
  dashboard: {
    all: ['dashboard'] as const,
    kpis: () => [...queryKeys.dashboard.all, 'kpis'] as const,
    dailySales: (date?: string) =>
      [...queryKeys.dashboard.all, 'daily-sales', date ?? 'today'] as const,
    teamPerformance: () => [...queryKeys.dashboard.all, 'team-performance'] as const,
    targetVsAchievement: () =>
      [...queryKeys.dashboard.all, 'target-vs-achievement'] as const,
    attendanceSummary: () => [...queryKeys.dashboard.all, 'attendance-summary'] as const,
    aiAnalytics: () => [...queryKeys.dashboard.all, 'ai-analytics'] as const,
  },
  distributors: {
    all: ['distributors'] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.distributors.all, 'list', filters ?? {}] as const,
    listInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.distributors.all, 'list-infinite', filters ?? {}] as const,
    options: (filters?: Record<string, unknown>) =>
      [...queryKeys.distributors.all, 'options', filters ?? {}] as const,
    detail: (id: string) => [...queryKeys.distributors.all, 'detail', id] as const,
    detailView: (id: string) =>
      [...queryKeys.distributors.all, 'detail-view', id] as const,
    performance: (id: string) =>
      [...queryKeys.distributors.all, 'performance', id] as const,
    pendingApproval: () => [...queryKeys.distributors.all, 'pending-approval'] as const,
  },
  retailers: {
    all: ['retailers'] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.retailers.all, 'list', filters ?? {}] as const,
    listInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.retailers.all, 'list-infinite', filters ?? {}] as const,
    detail: (id: string) => [...queryKeys.retailers.all, 'detail', id] as const,
    detailView: (id: string) => [...queryKeys.retailers.all, 'detail-view', id] as const,
  },
  /**
   * Retailer Analytics — read-only reports. Each key carries the whole filter
   * set, so changing a facet is a new cache entry rather than a refetch of the
   * same one.
   */
  retailerAnalytics: {
    all: ['retailer-analytics'] as const,
    summary: (filters: Record<string, unknown>) =>
      [...queryKeys.retailerAnalytics.all, 'summary', filters] as const,
    /** Zone / district / city / beat / product-wise sales. */
    dimensionSales: (dimension: string, filters: Record<string, unknown>) =>
      [...queryKeys.retailerAnalytics.all, 'dimension-sales', dimension, filters] as const,
    /** Counts per lifecycle tag (New Call, Dormant, …). */
    tagSummary: (filters: Record<string, unknown>) =>
      [...queryKeys.retailerAnalytics.all, 'tag-summary', filters] as const,
    /** Retailers behind one tag card. */
    tagged: (tag: string, filters: Record<string, unknown>) =>
      [...queryKeys.retailerAnalytics.all, 'tagged', tag, filters] as const,
    /** Beat-wise / city-wise groups of the retailer list. */
    listGroups: (dimension: string, filters: Record<string, unknown>) =>
      [...queryKeys.retailerAnalytics.all, 'list-groups', dimension, filters] as const,
    /** Retailers inside one beat/city group. */
    groupRetailers: (
      dimension: string,
      groupId: string,
      filters: Record<string, unknown>,
    ) =>
      [
        ...queryKeys.retailerAnalytics.all,
        'group-retailers',
        dimension,
        groupId,
        filters,
      ] as const,
  },
  /** Master Management — the small reference masters (outlet types, …). */
  masters: {
    all: ['masters'] as const,
    /** GET /outlet-types — one page of the outlet-type master. */
    outletTypes: (filters?: Record<string, unknown>) =>
      [...queryKeys.masters.all, 'outlet-types', filters ?? {}] as const,
    /** Infinite ("All") variant of the outlet-type list. */
    outletTypesInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.masters.all, 'outlet-types-infinite', filters ?? {}] as const,
    /** GET /outlet-types/{id} — a single outlet type. */
    outletType: (id: number) => [...queryKeys.masters.all, 'outlet-type', id] as const,
    /** GET /payment-conditions — one page of the payment-condition master. */
    paymentConditions: (filters?: Record<string, unknown>) =>
      [...queryKeys.masters.all, 'payment-conditions', filters ?? {}] as const,
    /** Infinite ("All") variant of the payment-condition list. */
    paymentConditionsInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.masters.all, 'payment-conditions-infinite', filters ?? {}] as const,
    /** GET /payment-conditions/{id} — a single payment condition. */
    paymentCondition: (id: number) =>
      [...queryKeys.masters.all, 'payment-condition', id] as const,
    /** GET /routes — the route master (dropdown source). */
    routes: (filters?: Record<string, unknown>) =>
      [...queryKeys.masters.all, 'routes', filters ?? {}] as const,
    /** GET /categories — the category master (assigned-products picker). */
    categories: (filters?: Record<string, unknown>) =>
      [...queryKeys.masters.all, 'categories', filters ?? {}] as const,
  },
  salesIncharge: {
    all: ['sales-incharge'] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.salesIncharge.all, 'list', filters ?? {}] as const,
    listInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.salesIncharge.all, 'list-infinite', filters ?? {}] as const,
    salesmen: (filters?: Record<string, unknown>) =>
      [...queryKeys.salesIncharge.all, 'salesmen', filters ?? {}] as const,
    options: (filters?: Record<string, unknown>) =>
      [...queryKeys.salesIncharge.all, 'options', filters ?? {}] as const,
    detail: (id: string) => [...queryKeys.salesIncharge.all, 'detail', id] as const,
    detailView: (id: string) =>
      [...queryKeys.salesIncharge.all, 'detail-view', id] as const,
    designations: (filters?: Record<string, unknown>) =>
      [...queryKeys.salesIncharge.all, 'designations', filters ?? {}] as const,
  },
  /** Sales-incharge-admin accounts — assignee pool for non-City hierarchy nodes. */
  salesInchargeAdmin: {
    all: ['sales-incharge-admin'] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.salesInchargeAdmin.all, 'list', filters ?? {}] as const,
  },
  /** Org-structure hierarchy tree (assembled from the flat /hierarchy rows). */
  hierarchy: {
    all: ['hierarchy'] as const,
    tree: () => [...queryKeys.hierarchy.all, 'tree'] as const,
    geoOptions: (level: string) =>
      [...queryKeys.hierarchy.all, 'geo-options', level] as const,
  },
  beats: {
    all: ['beats'] as const,
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.beats.all, 'list', filters ?? {}] as const,
    listInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.beats.all, 'list-infinite', filters ?? {}] as const,
    detail: (id: string) => [...queryKeys.beats.all, 'detail', id] as const,
    /** Beat dropdown options (`id` + name only), server-searched and paged. */
    options: (filters?: Record<string, unknown>) =>
      [...queryKeys.beats.all, 'options', filters ?? {}] as const,
    /** The beat nearest a pinned coordinate — keyed on the coordinate itself. */
    nearest: (latitude: string, longitude: string) =>
      [...queryKeys.beats.all, 'nearest', latitude, longitude] as const,
  },
  beatAllocation: {
    all: ['beat-allocation'] as const,
    /** Beats already allocated to a sales incharge (per-incharge + filters). */
    allocated: (inchargeId: string, filters?: Record<string, unknown>) =>
      [...queryKeys.beatAllocation.all, 'allocated', inchargeId, filters ?? {}] as const,
    /** Infinite ("All") variant of the allocated list. */
    allocatedInfinite: (inchargeId: string, filters?: Record<string, unknown>) =>
      [
        ...queryKeys.beatAllocation.all,
        'allocated-infinite',
        inchargeId,
        filters ?? {},
      ] as const,
    /** Beats available to allocate to a sales incharge (per-incharge + filters). */
    available: (inchargeId: string, filters?: Record<string, unknown>) =>
      [...queryKeys.beatAllocation.all, 'available', inchargeId, filters ?? {}] as const,
    /** Infinite ("All") variant of the available list. */
    availableInfinite: (inchargeId: string, filters?: Record<string, unknown>) =>
      [
        ...queryKeys.beatAllocation.all,
        'available-infinite',
        inchargeId,
        filters ?? {},
      ] as const,
  },
  /** Journey management — plans, the activity master and the live field day. */
  journey: {
    all: ['journey'] as const,
    /** GET /journey-plans — the allocation list (period + server-side filters). */
    plans: (filters?: Record<string, unknown>) =>
      [...queryKeys.journey.all, 'plans', filters ?? {}] as const,
    /** Infinite ("All") variant of the allocation list. */
    plansInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.journey.all, 'plans-infinite', filters ?? {}] as const,
    /** GET /journey-plans/{id} — one sales incharge's plan, with its allocation and strip. */
    plan: (id: string) => [...queryKeys.journey.all, 'plan', id] as const,
    /** GET /journey-plans/reps — the sales incharge switcher's options for a period. */
    reps: (periodMonth: string) =>
      [...queryKeys.journey.all, 'reps', periodMonth] as const,
    /**
     * GET /journey-plans/allocation-options — the allocatable activities and the
     * incharge's cities. Keyed by (sales incharge, period) because both narrow it:
     * the cities come from the beats he holds, and `total_days` from the month's
     * length.
     */
    allocationOptions: (inchargeId: string, periodMonth: string) =>
      [...queryKeys.journey.all, 'allocation-options', inchargeId, periodMonth] as const,
    /** GET /journey-plans/{id}/agent — the AI agent's transcript. */
    agent: (planId: string) => [...queryKeys.journey.all, 'agent', planId] as const,
    /** GET /activities — the activity master behind the day dropdown. */
    activities: (filters?: Record<string, unknown>) =>
      [...queryKeys.journey.all, 'activities', filters ?? {}] as const,
    /** GET /live-day/summaries — a window of field days (max 31). */
    liveDays: (filters?: Record<string, unknown>) =>
      [...queryKeys.journey.all, 'live-days', filters ?? {}] as const,
    /** GET /live-day/detail — one field day's timeline + route. */
    liveDay: (inchargeId: string, date: string) =>
      [...queryKeys.journey.all, 'live-day', inchargeId, date] as const,
  },
  /**
   * Field requests — the two work queues raised from the sales incharge's app
   * (beat changes on a planned day, and profile corrections). Both default to
   * `pending`, so the whole filter set is carried in the key: switching tab is
   * a new cache entry rather than a refetch of the same one.
   */
  fieldRequests: {
    all: ['field-requests'] as const,
    /** GET /beat-changes — one page of the beat-change queue. */
    beatChanges: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'beat-changes', filters ?? {}] as const,
    /** Infinite ("All") variant of the beat-change queue. */
    beatChangesInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'beat-changes-infinite', filters ?? {}] as const,
    /** GET /profile-edit-requests — one page of the profile-edit queue. */
    profileEdits: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'profile-edits', filters ?? {}] as const,
    /** Infinite ("All") variant of the profile-edit queue. */
    profileEditsInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'profile-edits-infinite', filters ?? {}] as const,
    /** GET /profile-edit-requests/{id} — one request in full. */
    profileEdit: (id: number) =>
      [...queryKeys.fieldRequests.all, 'profile-edit', id] as const,
    /** GET /beat-changes/{id} — one request in full (the deep-link read). */
    beatChange: (id: number) =>
      [...queryKeys.fieldRequests.all, 'beat-change', id] as const,
    /** GET /face-requests — one page of the face-registration queue. */
    faceRequests: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'face-requests', filters ?? {}] as const,
    /** Infinite ("All") variant of the face-registration queue. */
    faceRequestsInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'face-requests-infinite', filters ?? {}] as const,
    /** GET /face-requests/{id} — one request plus the rep's live face. */
    faceRequest: (id: number) =>
      [...queryKeys.fieldRequests.all, 'face-request', id] as const,
    /** GET /retailer-edit-requests — one page of the retailer-edit queue. */
    retailerEdits: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'retailer-edits', filters ?? {}] as const,
    /** Infinite ("All") variant of the retailer-edit queue. */
    retailerEditsInfinite: (filters?: Record<string, unknown>) =>
      [...queryKeys.fieldRequests.all, 'retailer-edits-infinite', filters ?? {}] as const,
    /** GET /retailer-edit-requests/{id} — one request plus the outlet as it is now. */
    retailerEdit: (id: number) =>
      [...queryKeys.fieldRequests.all, 'retailer-edit', id] as const,
  },
  /**
   * Location tracking — the GPS ledger reads. Separate from `journey` on
   * purpose: the live-day keys answer "what did he report doing", these answer
   * "where was the handset".
   */
  /**
   * Daily Summary — one page of the per-rep day report. The whole filter set
   * (date, region, tab, search, page, sort) is carried in the key.
   */
  dailySummary: {
    all: ['daily-summary'] as const,
    /** GET /daily-summary — one page of rows for a day. */
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.dailySummary.all, 'list', filters ?? {}] as const,
    /** GET /daily-summary/sales-details — one page of a rep's calls and sales on a day. */
    salesDetails: (params: Record<string, unknown>) =>
      [...queryKeys.dailySummary.all, 'sales-details', params] as const,
  },
  /**
   * Daily Reports — morning / evening field reports. The list key carries the
   * whole filter set; the detail key is one rep's report of one kind on one day.
   */
  dailyReports: {
    all: ['daily-reports'] as const,
    /** GET /daily-reports — one page of rows for a day and kind. */
    list: (filters?: Record<string, unknown>) =>
      [...queryKeys.dailyReports.all, 'list', filters ?? {}] as const,
    /** GET /daily-reports/:id/:kind — one rep's report. */
    detail: (salesInchargeId: string, kind: string, date: string) =>
      [...queryKeys.dailyReports.all, 'detail', salesInchargeId, kind, date] as const,
  },
  locationTracking: {
    all: ['location-tracking'] as const,
    /** GET /locations/live — one page of the fleet's latest fixes. */
    fleet: (filters?: Record<string, unknown>) =>
      [...queryKeys.locationTracking.all, 'fleet', filters ?? {}] as const,
    /** GET /locations/trail — one rep's whole day of fixes. */
    trail: (inchargeId: string, trackedDate: string) =>
      [...queryKeys.locationTracking.all, 'trail', inchargeId, trackedDate] as const,
  },
  /**
   * Google Places lookups (see `features/places`). Server state like any other,
   * just someone else's server — and cached hard: what a shop is called, and
   * where it is, does not change between two clicks on a map pin.
   */
  places: {
    all: ['places'] as const,
    /** The place nearest a coordinate — keyed on the coordinate strings. */
    near: (latitude: string, longitude: string) =>
      [...queryKeys.places.all, 'near', latitude, longitude] as const,
    /** GET /places/{id} — one place in full. */
    details: (placeId: string) => [...queryKeys.places.all, 'details', placeId] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: () => [...queryKeys.notifications.all, 'list'] as const,
    greetings: () => [...queryKeys.notifications.all, 'greetings'] as const,
    /**
     * The bell's own feed. Per-USER, not per-company — unlike almost everything
     * else in here, switching tenant does not change what it holds.
     */
    inbox: {
      // Spelled out rather than spread from `notifications.all`: an eagerly
      // evaluated self-reference would make the whole factory circular.
      all: ['notifications', 'inbox'] as const,
      /**
       * Every inbox LIST, whichever tab — the prefix to match when rewriting
       * cached rows. `inbox.all` would also match the count, whose data is a
       * bare number and not a page of rows.
       */
      lists: () => [...queryKeys.notifications.inbox.all, 'list'] as const,
      /** GET /notifications/inbox — the dropdown's list, keyed by its tab. */
      list: (filters?: Record<string, unknown>) =>
        [...queryKeys.notifications.inbox.lists(), filters ?? {}] as const,
      /** GET /notifications/inbox/unread-count — the badge. Polled. */
      unreadCount: () =>
        [...queryKeys.notifications.inbox.all, 'unread-count'] as const,
    },
  },
  location: {
    all: ['location'] as const,
    states: (filters?: Record<string, unknown>) =>
      [...queryKeys.location.all, 'states', filters ?? {}] as const,
    zones: (filters?: Record<string, unknown>) =>
      [...queryKeys.location.all, 'zones', filters ?? {}] as const,
    districts: (filters?: Record<string, unknown>) =>
      [...queryKeys.location.all, 'districts', filters ?? {}] as const,
    talukas: (filters?: Record<string, unknown>) =>
      [...queryKeys.location.all, 'talukas', filters ?? {}] as const,
    cities: (filters?: Record<string, unknown>) =>
      [...queryKeys.location.all, 'cities', filters ?? {}] as const,
  },
  /**
   * Unsubmitted form drafts (see `lib/form-drafts.ts`). Device-local, not
   * server state — Query is used purely as the async cache over IndexedDB, so
   * the header's draft counter re-renders the moment a form saves one.
   */
  drafts: {
    all: ['drafts'] as const,
    list: (formKey: string) => [...queryKeys.drafts.all, 'list', formKey] as const,
  },
} as const
