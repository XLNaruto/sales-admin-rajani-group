# Modules — Sales Admin Portal

Sales Admin Portal (`sales-admin-rajani-group`) — routed screens, from XL Naruto's commits only.
Dates are the first commit by XL Naruto that added each screen's route file in `src/routes`; sidebar placement is as declared in [navigation.ts](../src/config/navigation.ts).
Redirect-only routes (`/`, `/journey/allocations`, `/journey/approvals`, and the four `/requests/*/$id` paths) are not listed.

**Total: 34 modules**

| # | Module Name | Menu Name | File Name | Route | Date | Sidebar Menu |
|---|---|---|---|---|---|---|
| 1 | Auth | Login | [login-page.tsx](../src/features/auth/pages/login-page.tsx) | `/login` | 2026-07-07 | Not in sidebar (sign-in) |
| 2 | Dashboard | Dashboard | [dashboard-page.tsx](../src/features/dashboard/pages/dashboard-page.tsx) | `/dashboard` | 2026-07-07 | Overview › Dashboard |
| 3 | Distributor Management | Distributors | [distributors-page.tsx](../src/features/distributor-management/pages/distributors-page.tsx) | `/distributors` | 2026-07-07 | Network › Distributor Management |
| 4 | Distributor Management | Create / Edit Distributor | [distributor-create-page.tsx](../src/features/distributor-management/pages/distributor-create-page.tsx) | `/distributors/create` | 2026-07-07 | Network › Distributor Management (inner screen) |
| 5 | Notifications | Notifications | [notifications-page.tsx](../src/features/notifications/pages/notifications-page.tsx) | `/notifications` | 2026-07-07 | Not in sidebar (topbar bell) |
| 6 | Retailer Management | Create / Edit Retailer | [retailer-create-page.tsx](../src/features/retailer-management/pages/retailer-create-page.tsx) | `/retailers/create` | 2026-07-07 | Network › Retailer Management (inner screen) |
| 7 | Sales Incharge | Beat Allocation | [beat-allocation-page.tsx](../src/features/sales-incharge/pages/beat-allocation-page.tsx) | `/sales-incharge/beat-allocation` | 2026-07-07 | Sales Incharge › Beat Allocation |
| 8 | Sales Incharge | Create / Edit Sales Incharge | [sales-incharge-create-page.tsx](../src/features/sales-incharge/pages/sales-incharge-create-page.tsx) | `/sales-incharge/create` | 2026-07-07 | Sales Incharge › Sales Incharge (inner screen) |
| 9 | Profile | My Profile | [my-profile-page.tsx](../src/features/profile/pages/my-profile-page.tsx) | `/profile` | 2026-07-17 | Not in sidebar (topbar profile menu) |
| 10 | Sales Incharge | Hierarchy | [sales-incharge-hierarchy-page.tsx](../src/features/sales-incharge/pages/sales-incharge-hierarchy-page.tsx) | `/sales-incharge/hierarchy` | 2026-07-21 | Not in sidebar (menu item commented out) |
| 11 | Beat Creation | Beat Creation | [beats-page.tsx](../src/features/beat-creation/pages/beats-page.tsx) | `/beats` | 2026-07-27 | Beat Foundation › Beat Creation |
| 12 | Retailer Management | Retailers | [retailers-page.tsx](../src/features/retailer-management/pages/retailers-page.tsx) | `/retailers` | 2026-07-27 | Network › Retailer Management |
| 13 | Sales Incharge | Sales Incharge | [sales-incharge-page.tsx](../src/features/sales-incharge/pages/sales-incharge-page.tsx) | `/sales-incharge` | 2026-07-27 | Sales Incharge › Sales Incharge |
| 14 | Journey Management | Plan Detail | [journey-plan-page.tsx](../src/features/journey-management/pages/journey-plan-page.tsx) | `/journey/plan` | 2026-08-03 | Journey Management › Plan Detail |
| 15 | Journey Management | Live Map | [live-map-page.tsx](../src/features/journey-management/pages/live-map-page.tsx) | `/journey/live-map` | 2026-08-03 | Journey Management › Live Map |
| 16 | Journey Management | Day Trail | [live-day-page.tsx](../src/features/journey-management/pages/live-day-page.tsx) | `/journey/live-day` | 2026-08-03 | Journey Management › Live Map (inner screen) |
| 17 | Journey Management | Monthly Plans | [allocation-list-page.tsx](../src/features/journey-management/pages/allocation-list-page.tsx) | `/journey/plans` | 2026-08-04 | Journey Management › Monthly Plans |
| 18 | Master Management | Outlet Types | [outlet-types-page.tsx](../src/features/master-management/outlet-types/pages/outlet-types-page.tsx) | `/masters/outlet-types` | 2026-08-06 | Master Management › Outlet Types |
| 19 | Master Management | Payment Conditions | [payment-conditions-page.tsx](../src/features/master-management/payment-conditions/pages/payment-conditions-page.tsx) | `/masters/payment-conditions` | 2026-08-06 | Master Management › Payment Conditions |
| 20 | Retailer Analytics | Retailer Analytics | [retailer-analytics-page.tsx](../src/features/retailer-analytics/pages/retailer-analytics-page.tsx) | `/retailers/analytics` | 2026-08-13 | Network › Retailer Analytics |
| 21 | Field Requests | Beat Change Requests | [beat-changes-page.tsx](../src/features/field-requests/beat-changes/pages/beat-changes-page.tsx) | `/requests/beat-changes` | 2026-08-26 | Field Requests › Beat Change Requests |
| 22 | Field Requests | Profile Edit Requests | [profile-edit-requests-page.tsx](../src/features/field-requests/profile-edit-requests/pages/profile-edit-requests-page.tsx) | `/requests/profile-edits` | 2026-08-26 | Field Requests › Profile Edit Requests |
| 23 | Location Tracking | Location Tracking | [fleet-map-page.tsx](../src/features/location-tracking/pages/fleet-map-page.tsx) | `/tracking/live` | 2026-09-01 | Location Tracking › Location Tracking |
| 24 | Location Tracking | Rep Day Trail | [rep-trail-page.tsx](../src/features/location-tracking/pages/rep-trail-page.tsx) | `/tracking/trail` | 2026-09-01 | Location Tracking (inner screen) |
| 25 | Field Requests | Beat Change Request | [beat-change-detail-page.tsx](../src/features/field-requests/beat-changes/pages/beat-change-detail-page.tsx) | `/requests/beat-changes/detail` | 2026-09-14 | Field Requests › Beat Change Requests (inner screen) |
| 26 | Field Requests | Profile Edit Request | [profile-edit-request-detail-page.tsx](../src/features/field-requests/profile-edit-requests/pages/profile-edit-request-detail-page.tsx) | `/requests/profile-edits/detail` | 2026-09-14 | Field Requests › Profile Edit Requests (inner screen) |
| 27 | Daily Summary | Daily Summary | [daily-summary-page.tsx](../src/features/daily-summary/pages/daily-summary-page.tsx) | `/daily-summary` | 2026-10-02 | Overview › Daily Summary |
| 28 | Daily Reports | Daily Reports | [daily-reports-page.tsx](../src/features/daily-reports/pages/daily-reports-page.tsx) | `/daily-reports` | 2026-10-12 | Overview › Daily Reports |
| 29 | Daily Reports | Daily Report | [daily-report-detail-page.tsx](../src/features/daily-reports/pages/daily-report-detail-page.tsx) | `/daily-reports/detail` | 2026-10-12 | Overview › Daily Reports (inner screen) |
| 30 | Field Requests | Face Requests | [face-requests-page.tsx](../src/features/field-requests/face-requests/pages/face-requests-page.tsx) | `/requests/face-requests` | 2026-11-19 | Field Requests › Face Requests |
| 31 | Field Requests | Face Request | [face-request-detail-page.tsx](../src/features/field-requests/face-requests/pages/face-request-detail-page.tsx) | `/requests/face-requests/detail` | 2026-11-20 | Field Requests › Face Requests (inner screen) |
| 32 | Field Requests | Retailer Edit Requests | [retailer-edit-requests-page.tsx](../src/features/field-requests/retailer-edit-requests/pages/retailer-edit-requests-page.tsx) | `/requests/retailer-edits` | 2026-11-20 | Field Requests › Retailer Edit Requests |
| 33 | Field Requests | Retailer Edit Request | [retailer-edit-request-detail-page.tsx](../src/features/field-requests/retailer-edit-requests/pages/retailer-edit-request-detail-page.tsx) | `/requests/retailer-edits/detail` | 2026-11-20 | Field Requests › Retailer Edit Requests (inner screen) |
| 34 | Daily Summary | Sales Details | [sales-details-page.tsx](../src/features/daily-summary/pages/sales-details-page.tsx) | `/daily-summary/sales-details` | 2026-11-21 | Overview › Daily Summary (inner screen) |
