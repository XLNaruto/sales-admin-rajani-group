# Writer spec — Sales Admin Portal technical reference

You are writing ONE fragment of a Word technical reference. Audience: a developer new to the codebase who must maintain it from this document alone. Output is a Markdown-subset file that a script (`build.js`) converts to .docx. Repo root (read-only): "/media/XpertLab-6/current project/Renish/5.New_Projects/sales-admin-rajani-group".

## Hard rules
- Never use the word "handover". Never print any generation date.
- Present tense, declarative. Describe what the code DOES.
- NEVER INVENT. Every endpoint, query param, payload key, permission key, storage key, regex, default comes from source. Read the route file, the page, its hooks, the feature's `api/*-api.ts`, `schemas.ts`, `lib/` and `src/lib/endpoints.ts`. If something is unverifiable, say so plainly ("not verifiable from the client code").
- Exact names and casing; wrap identifiers, file paths, routes, endpoints, payload keys, permission keys and literals in `backticks`.
- No marketing tone ("robust", "seamless", "powerful"), no filler transitions.
- DO NOT restate anything in the Conventions block below. Refer to it instead ("standard error handling", "list response shape", "`?data=` params", "presigned upload", "form drafts"). Only mention a screen's behaviour when it DEVIATES from a convention or adds to it.
- API calls written as: GET `/sales-incharge-admin/distributors` (`page`, `page_size`, `search`, `status`) for query params, and POST `/sales-incharge-admin/distributors` ({ `firm_name`, `mobile`, … }) for bodies. Use the WIRE (snake_case) key names the request actually sends; name the client-side mapper when it matters.
- Give each screen's permission keys: the route guard (`requirePermission`) and the buttons gated by `useCan()` / `<Can>`.
- Keep it tight: a screen's "How it works" is typically 5–14 bullets. Large screens (forms, journey plan, live map) may use more, or sub-bullets, but prioritise mechanics a maintainer needs (payloads, validation rules, branching, query keys that are invalidated, navigation, formulas, polling intervals, socket events) over UI trivia.
- Trivial screens (thin wrappers, redirects, simple lists) collapse to 2–3 sentences in a plain paragraph after the bold name.
- Where screens are near-identical (e.g. the four Field Request queues), write ONE full unit for the base screen and a comparison table for the rest on only the axes that differ, plus a short unit per clone.
- Mention the feature's main files (page, hooks, api) by path relative to `src/` in the first bullet of each screen.

## Markup (only these constructs)
```
## Sidebar item name                -> Heading 2, listed on the contents page: a sidebar item of the section's group,
                                       named exactly as its `label` in src/config/navigation.ts. Omit when the section
                                       has a single sidebar item.
### Other sub-heading               -> looks like Heading 2 in the body but stays off the contents page (screens with
                                       no sidebar item, shared components, pure-function libraries)
**Screen name (`/route`)**          -> bold screen title paragraph (one line, on its own)
**Purpose:** One sentence.
**How it works:**
- bullet                            -> level-1 bullet
  - sub-bullet                      -> level-2 bullet (two spaces)
Plain paragraph text.
| Col | Col |                       -> real table; first row header; second row |---|---|
|---|---|
| a | b |
```
Inline: `code`, **bold**, *italic*. No other Markdown (no numbered lists, no links, no images, no HTML, no `>` quotes). A literal `|` inside a table cell must be inside backticks or escaped `\|`. Blank line between blocks. Do not write a section title (H1) — the assembler adds it. Start the fragment with a 1–3 sentence orientation paragraph for the section.

## No notes section
Do not write `>>` lines. Bugs, dead code and naming inconsistencies are not documented in the fragment; list any you notice in your final chat reply instead.

## Conventions block (already written — do not repeat)
- Entry/shell: `main.tsx` silences console in PROD, rehydrates the auth store before render; router `basepath` `BASE_URL`, `defaultPreload: 'intent'`, `NotFound` / `RouteError` (403 → Access denied); title `Sales Admin | <page>`; `OfflineScreen`.
- Route tree generated (`routeTree.gen.ts`, gitignored); `/` → `/dashboard`; `_auth` / `_authenticated` pathless guards; `DashboardLayout`.
- API layer: single axios `apiClient` (`baseURL` `VITE_APP_API_URL`, Bearer token, 20 s timeout), `http.get/post/put/patch/delete` returning `data`, `asForm` flag; paths in `src/lib/endpoints.ts`; feature `api/*-api.ts` = async functions + Zod parse + snake→camel mapping; `api/use-*.ts` = Query hooks.
- Errors: `asApiError` → `ApiError { message, status, details, code }`; `toastMutationError` (409 shows server text), `toastApiSuccess`.
- Auth/session: password-login, `GET /me`, `useAuthStore` encrypted in IndexedDB, remember-me 365 days, session-only via BroadcastChannel; 401 → single-flight refresh + replay, else force sign-out; 25-min background refresh; logout clears stores, drafts, socket.
- Shell: push registration, `GET /sales-incharge-admin/config` → `mediaBaseUrl`, permissions load, Sidebar/Topbar/CompanySelectGate.
- Company (tenant): `/me/companies`, `/me/company/select`, `useCompanyStore`.
- Permissions: `GET /sales-incharge-admin/permissions` → `items`; sidebar `permission`; `requirePermission` in `beforeLoad` (403 screen); `useCan()` / `<Can>`.
- Sidebar/titles from `src/config/navigation.ts` (`navGroups`, `extraTitles`, breadcrumbs).
- `?data=` params: `encryptParams` / `decryptParams` (XOR + base64url), `validateDataSearch`; legacy `$id.tsx` routes redirect to `detail?data=`.
- Server state in TanStack Query (`staleTime` 30 s, no retry on 4xx), keys in `src/lib/query-keys.ts`, mutations invalidate the feature's `all` key; Zustand only for client state.
- Tables: generic `<DataTable>`; server or client pagination/sorting; skeletons; empty state; page-size Combobox; "All" = `ALL_PAGE_SIZE` −1 → infinite scroll, batches of 100, 150 px threshold.
- List response shape: query `page`, `page_size`, `search`, filters; response `<rows>`, `total`, `page`, `page_size`, `total_pages` → `{ items, total, page, pageSize, totalPages }`; `…/options` endpoints for dropdowns (`:lookup` permission).
- Forms: react-hook-form + `zodResolver`, inline errors, logic in `hooks/use-*-form.ts` + `lib/*-form.ts`; `Combobox`, `react-date-picker`, `react-day-picker`, `IfscInput`; shared components in `src/components/common`.
- Form drafts: `useDrafts` / `useFormDraft`, IndexedDB encrypted, per user + company, 30-day TTL, `DraftsButton`, cleared on submit and logout.
- File upload: presign → PUT `upload_url` → save `key`s; `mediaUrl(path)`.
- Toasts (`toastsuccessmsg` 2000 ms, `toasterrormsg` 4500 ms, sonner); `ConfirmDialog`; `Dialog` / `Sheet`.
- Realtime: one Socket.IO socket, namespace `/salesInchargeAdmin`, rooms named by the API.
- Money `₹` Indian grouping; dates via `date-fns`, wire `YYYY-MM-DD`.
