Master Management holds the small reference masters that other forms pick from. `src/features/master-management` has one self-contained sub-module per master, and the barrel `index.ts` re-exports all of them. Two sub-modules have screens: `outlet-types/` (the retailer form's Outlet Type select) and `payment-conditions/` (the distributor form's Payment Condition select). The other two, `routes/` and `categories/`, have no route or sidebar item and are documented under Read-only masters below. Every query key lives under `queryKeys.masters`, and every mutation in the feature invalidates `queryKeys.masters.all`.

## Outlet Types

**Outlet Types (`/masters/outlet-types`)**

**Purpose:** Lists, adds, renames and deletes the outlet types that retailers are classified by.

**How it works:**
- Files: `routes/_authenticated/masters/route.tsx` (a plain `Outlet` layout, no guard), `routes/_authenticated/masters/outlet-types.tsx`, `features/master-management/outlet-types/pages/outlet-types-page.tsx`, `hooks/use-outlet-types-list.ts`, `hooks/use-outlet-type-form.ts`, `lib/outlet-type-form.ts`, `components/outlet-type-toolbar.tsx`, `components/outlet-type-form-dialog.tsx`, `api/use-outlet-types.ts`, `api/outlet-type-api.ts`, `schemas.ts`.
- Permissions: the route guard is `requirePermission('outlet-type:list')`. `useCan()` gates Add Outlet Type and the empty-state button (`outlet-type:create`), Edit (`outlet-type:update`) and Delete (`outlet-type:delete`). When the user holds neither update nor delete, the Actions column is left out entirely. A 403 on the list renders `<Forbidden />`.
- List: GET `/sales-incharge-admin/outlet-types` (`page`, `page_size`, `search`, `sort_by`, `sort_order`). Rows come back under `outlet_types` as `{ id, type_name }`, and `outletTypeRowSchema` maps `type_name` to `name`. There is no status filter. The default page size is 5, the options are 5, 10, 25 and 50 plus All, and filter or sort changes return to page 1. Keys: `queryKeys.masters.outletTypes(params)` / `outletTypesInfinite(params)`.
- Toolbar: the shared `FilterBar` with a name search box only ("Search by outlet type name…") and the refresh control.
- Columns: #, Actions, Outlet Type. Only Outlet Type is sortable, sent as `sort_by` `type_name`. The API type `OutletTypeSortBy` also allows `created_at` and `updated_at`.
- Add and edit share one modal (`OutletTypeFormDialog`), mounted only while open. In edit mode the form is seeded from the list row; the page does not call GET by id. The single field, Outlet Type Name, is validated by `outletTypeSchema`: `name` trimmed, min 2 ("Enter the outlet type name"), max 100 ("Name is too long").
- Create: POST `/sales-incharge-admin/outlet-types` ({ `type_name` }). Update: PATCH `/sales-incharge-admin/outlet-types/{id}` ({ `type_name` }). The value is trimmed in `toBody`. On success the toast reads "Outlet type created" / "Outlet type updated" and the modal closes.
- Delete: `ConfirmDialog` ("Retailers already classified under it keep the reference"), then DELETE `/sales-incharge-admin/outlet-types/{id}`, whose response must parse as `{ success: boolean }`. The success toast reads "<name> removed". The API refuses with `409 OUTLET_TYPE_IN_USE` while a retailer still uses the type.
- Errors on save and delete go through `toastApiError` rather than `toastMutationError`, so the server's message is shown for every status, not only for 409. A duplicate name returns 409.
- Other exports: `useOutletTypes()` is the dropdown read, used by `retailer-management/hooks/use-retailer-selects.ts` and `field-requests/retailer-edit-requests/hooks/use-retailer-edit-names.ts`. It requests `page_size` 100, `sort_by` `type_name`, `sort_order` `asc`, with `staleTime` 5 min. `useOutletType(id)` wraps GET `/sales-incharge-admin/outlet-types/{id}` (key `queryKeys.masters.outletType(id)`).

## Payment Conditions

**Payment Conditions (`/masters/payment-conditions`)**

**Purpose:** Lists, adds, renames and deletes the payment terms a distributor can be onboarded with (for example `Credit 30 Days`).

**How it works:**
- Files: `routes/_authenticated/masters/payment-conditions.tsx` and `features/master-management/payment-conditions/` with the same file set as Outlet Types (`pages/payment-conditions-page.tsx`, `hooks/use-payment-conditions-list.ts`, `hooks/use-payment-condition-form.ts`, `lib/payment-condition-form.ts`, `components/payment-condition-toolbar.tsx`, `components/payment-condition-form-dialog.tsx`, `api/use-payment-conditions.ts`, `api/payment-condition-api.ts`, `schemas.ts`).
- The screen works line for line like Outlet Types, apart from the differences in the table below.
- Its dropdown read, `usePaymentConditions()`, feeds the Payment Condition select on the distributor form, which stores the chosen id as `payment_condition_id`. It requests `page_size` 100, `sort_by` `condition_name`, `sort_order` `asc`, with `staleTime` 5 min.

| Axis | Outlet Types | Payment Conditions |
|---|---|---|
| Route guard / sidebar permission | `outlet-type:list` | `payment-condition:list` |
| Button permissions | `outlet-type:create` / `:update` / `:delete` | `payment-condition:create` / `:update` / `:delete` |
| Endpoints | `/sales-incharge-admin/outlet-types`, `…/outlet-types/{id}` | `/sales-incharge-admin/payment-conditions`, `…/payment-conditions/{id}` |
| Name key on the wire (body and row) | `type_name` | `condition_name` |
| List rows array | `outlet_types` | `payment_conditions` |
| `sort_by` for the name column | `type_name` | `condition_name` |
| Query keys | `masters.outletTypes` / `outletTypesInfinite` / `outletType` | `masters.paymentConditions` / `paymentConditionsInfinite` / `paymentCondition` |
| Delete refusal | `409 OUTLET_TYPE_IN_USE` (a retailer uses it) | `409 PAYMENT_CONDITION_IN_USE` (a distributor trades on it) |
| Delete dialog text | "Retailers already classified under it keep the reference." | "It can't be deleted while a distributor still trades on it." |
| Field label / placeholder | Outlet Type Name / "e.g. Kirana Store" | Payment Condition Name / "e.g. Credit 30 Days" |
| Validation message (min 2) | "Enter the outlet type name" | "Enter the payment condition name" |
| Consumer of the dropdown read | Retailer form, retailer edit requests | Distributor form |

### Read-only masters

**Routes (no screen)**

`master-management/routes/` wraps GET `/sales-incharge-admin/routes` (`page`, `page_size`, `id`, `warehouse_id`, `search`, `sort_by`, `sort_order`). Rows come back under `routes` as `{ id, name, code, warehouse_id, warehouse_name }`. `useRoutes()` (key `queryKeys.masters.routes(params)`, `staleTime` 5 min) requests one page of 100 sorted by name. The API has no write endpoints, the module has no route, and its only consumer is the distributor form's Delivery Route select.

**Categories (no screen)**

`master-management/categories/` has no route and no sidebar item. Categories are maintained elsewhere (the module comment names the Billing Admin panel). `fetchCategories` calls GET `/sales-incharge-admin/categories` (`page`, `page_size`, `type`, `status`, `search`) and reads `categories`. `useMainCategoryOptions(companyIds)` requests `type` `parent`, `status` `active`, `page_size` 100, keyed by `queryKeys.masters.categories({ …, companyId })`, and runs only while a company is selected. The endpoint returns only the selected company's categories and carries no `company_id`, so every row is attributed to the selected company. `options` keeps the rows whose company is in `companyIds`, while `all` returns every row. It backs the distributor form's Assigned Products picker.
