# Prompt: Generate a project technical documentation file (.docx)

> Paste everything below into Claude Code from the repo root.
> The inputs below are already filled in for this project. The build pipeline lives in `docs/reference-src` (`build.sh`).

---

You are writing a **technical reference document** for this codebase. The audience is a
developer who has never seen the project and must be able to maintain it after reading
this document alone. Deliver it as a single Word file.

## Inputs

- **Project name:** `Sales Admin Portal — Rajani Group`
- **Scope:** `the whole React app in ./src (every routed screen under src/routes)`
- **Output path:** `./docs/Rajani-Group-Sales-Admin-Portal-Technical-Reference.docx`

Do not use the word "handover" anywhere — not in the file name and not in the
document's content (headings, body text, footnotes, or the table of contents).

Do not print a generation date anywhere — no "Generated <date>" line on the title
block, in a header/footer, or in the document properties.

## Phase 1 — Survey before you write

Do not write a single line of the document until you have:

1. Read the entry point, the router, and the app shell, and produced a **complete list of
   live routes** (path → component → file). Read the build config and `.env*` files for
   environment variables and API base URLs.
2. Read every component that a live route mounts, plus shared helpers (API layer, auth,
   encryption, formatting, reusable tables/forms) and every global store.
3. Classified every file as **active** or **dead**. Dead = legacy, duplicated, or
   alternate variants not reachable from a live route (names containing `copy`, `Two`,
   `old`, `.bak`, parallel directory trees, components imported but never routed,
   routes commented out). Keep this list — it goes in footnotes, not the body.
4. Listed every backend endpoint the app calls, with its HTTP method and exact request
   payload keys.

Report the route list and the dead-file list to me and **wait for my confirmation**
before writing. If something is genuinely unreadable or ambiguous, ask — do not invent.

## Phase 2 — Structure

### Opening

One short paragraph: what the app is, its stack and major framework versions, what is in
scope, and a sentence stating that legacy/alternate variants exist and are only noted in
passing.

### "Conventions used across the whole project"

A bulleted section of behaviours shared by nearly every screen, stated **once here and
never repeated**. Derive the bullets from the actual code; typically:

- **API layer** — the request helpers, base URL, header construction, auth token attachment,
  JSON vs multipart switching, error behaviour.
- **Success check** — the exact condition the code treats as success (quote the expression).
- **Auth / session** — where the token lives, how it is encrypted, how the router gates on it,
  what logout does.
- **List response shape** — the standard list endpoint call and the literal response envelope.
- **Tables** — shared table components and the features they provide (search, sort,
  pagination, page sizes, empty state, defaults).
- **Forms** — form/validation library, input libraries, loading and reset behaviour.
- **Toasts & dialogs** — which library does what.
- **State passing between screens** — cookies vs URL params vs router state, and the
  per-flow key prefixes.
- **Money / currency**, **Payments**, **Global shell** — only if the app has them.

Drop any bullet that does not apply. Add ones that do.

### Numbered feature sections

Group the routes into 8–12 numbered sections by feature area (auth, global layout/nav,
profile, each product or purchase flow, post-purchase, static/legal, etc.). Order them
roughly in the order a new developer would meet them.

Each section opens with a 1–3 sentence orientation paragraph explaining what the group
covers and what the screens share.

### Screen unit — use this shape for every screen

```
**Screen name (`/route`)**

**Purpose:** One sentence. What the user accomplishes here.

**How it works:**

- Bulleted mechanics. Fields and validation rules. Every API call written as
  METHOD endpoint ({ exact, payload, keys }). Cookie and storage keys by literal
  name. Branching behaviour spelled out (success vs failure, logged-in vs not).
  Where the user goes next.
```

Trivial screens (static pages, confirmation screens, loading placeholders) collapse to
two or three sentences — do not pad them into the full shape.

### Section footnote

End sections that have them with an *italic* note listing unused/legacy variants, latent
bugs you spotted, naming inconsistencies, and handlers that are defined but not wired to
any UI. Flag these plainly; they are the highest-value part of this document.

### Comparison tables

Where two flows are near-identical (e.g. single-buy vs cart, or three cloned purchase
journeys), use a small table comparing them on the axes that actually differ, rather than
documenting both in full.

### Final section — "Third-party services & library usage"

Consolidate every external service (auth, payments, push, maps, analytics) with what it is
used for and which env vars configure it, then group notable npm dependencies by role
(routing & state, forms & inputs, feedback & dialogs, content & display, etc.).

## Style rules

- Present tense, declarative. Describe what the code **does**, not what it should do.
- **Never invent.** Every endpoint, payload key, cookie name, regex, and default must come
  from the source. If you cannot verify something, write what you can verify and flag the gap.
- Exact names, exact casing, `code formatting` for identifiers, paths, routes, and endpoints.
- No marketing tone, no "robust"/"seamless"/"powerful", no filler transitions.
- No section is allowed to restate a convention already covered in the conventions block —
  reference it instead.
- Bold the screen name and the `**Purpose:**` / `**How it works:**` labels so the document
  scans.

## Phase 3 — Output

Write the document to the output path as a real `.docx`:

- Heading styles for section headings so the navigation pane works.
- Real bullet lists and real Word tables (not ASCII).
- A table of contents at the top, listing every heading with its page number,
  right-aligned with a dot leader. Write the entries out as text rather than
  leaving an empty `TOC` field — an unrefreshed field renders as a blank first
  page outside Word.
- A page number in the footer of every page.
- A title that fits on one line, with no fixed ("exact") line height on the title
  or headings, so nothing is clipped.

When done, tell me the route count, the section count, and anything you flagged as a
suspected bug or dead code.
