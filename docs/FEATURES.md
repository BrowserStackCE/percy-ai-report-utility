# Percy AI Report Utility — Features Implemented

## CLI (`percy-report-utility` / `percy-report`)

- `login` validates Percy project token and/or BrowserStack credentials against the Percy API.
- Saves valid credentials locally to `~/.percy-report/credentials.json` (owner-only permissions).
- Opens the report website already signed in via a URL-fragment handoff (no backend involved).
- Credentials accepted via flags, env vars (`PERCY_TOKEN`, `BROWSERSTACK_USERNAME`, `BROWSERSTACK_ACCESS_KEY`) or hidden interactive prompts.
- `status` re-validates stored credentials.
- `logout` removes local credentials and signs out of the website.
- CI/headless-safe: no browser or prompts when `CI` is set, no TTY, or `--no-open` is passed.
- Clear error mapping (401/403/404/422/429/5xx/network) and distinct exit codes (0/1/2).
- `PERCY_REPORT_URL` overrides the target site URL.
- CLI unit tests for commands and Percy auth.

## Authentication (website)

- Login page and `/auth/callback` that reads credentials from the URL fragment and stores them in a cookie.
- `/auth/logout` callback to clear the session.
- Auth provider shared across the app.

## Projects

- Projects page listing all projects visible to the credentials, with search by name or slug.
- Pagination (20 per page) and per-project details (organization/owner, etc.).
- Product filter (project types) and a selected-project context used across the app.
- Projects cache for faster reloads.

## Builds

- Home page lists builds for the selected project.
- Filter builds by state (finished, processing, waiting, failed) and search.
- Build table shows number, ID, branch/commit, state, review state, and durations.
- Pagination and loading skeletons/overlays.

## Build Details (`/reports/:buildId`)

- Tabbed view: Overview, Snapshots, Details.
- Report header with build context and key stat cards.
- AI summary stats: likely bugs, not bugs, category breakdown (stacked bars).
- Full list of all Percy fields returned; missing fields grouped in a "not returned" card.
- Snapshots section with summary and per-snapshot comparisons.

## Analytics (`/analytics`)

- Build-level: trend over time, failure analysis, parallel/shard integrity, PR quality, review SLA, reviewer workload.
- Snapshot-level: noisiest/flaky snapshots, diff distribution, AI effectiveness, comment hotspots, rendering risk, responsive (width/browser) analysis, review breakdown, test-case traceability.
- Configurable number of builds analysed.
- Charts, KPI tiles, data tables and info tooltips.

## PDF export

- **Build report** (`/reports/:buildId`): "Download PDF" produces one document with Overview, every snapshot (full table, not just one page) and Build details, section by section. It waits for all snapshots to load first.
- **Project analytics** (`/analytics`): "Download PDF" exports the build analytics and snapshot analytics together; the button is disabled until all data has loaded.
- Uses the browser's print engine (choose "Save as PDF"), so text stays selectable and charts stay vector. A print stylesheet hides the app chrome, forces the light theme, keeps cards from splitting across pages and repeats table headers.

## Security

- External links from Percy data go through `safeHref` (http/https only) and use `rel="noopener noreferrer"`.
- Dependencies audited (`npm audit`: 0 vulnerabilities after upgrading `react-router`).

## Report prototype (mock data)

- Insights tab: build summary, category and page breakdown, history chart.
- Findings tab: search, sort, group by category/page, filter by classification/category, detail drawer.
- Comparison page: baseline vs target, side-by-side or stacked, browser and width selectors.
- Classification shown as Likely bug / Not a bug / Not classified (no invented severity).

## App shell & UX

- Sidebar layout with breadcrumb, collapsible navigation and hamburger toggle.
- Light/dark theme toggle.
- Time zone picker with consistent date formatting.
- Hot-reload/refresh data button.
- Shared UI library (cards, tables, drawers, popovers, tabs, badges, charts, pagination, etc.).
- 404 and "Coming soon" pages.

## Data layer

- Typed Percy API client (JSON:API) for projects, builds and snapshots with mappers.
- Error classification with retryable detection and data caching.
- Hooks for single/paged/all builds and snapshots (`useAllBuilds`, `useAllSnapshots`, etc.).
- Vitest unit tests for API, aggregation, analytics, scope and date formatting.

## Deployment & docs

- Vite + React 19 + TypeScript + Tailwind app, deployed via Vercel (`vercel.json`).
- `docs/percy-api-reporting-opportunities.md` lists Percy API reporting ideas.
