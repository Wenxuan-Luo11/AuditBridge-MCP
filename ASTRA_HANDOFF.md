# Astra handoff: redesign the entire AuditBridge application

Historical design assignment, completed and accepted 2026-12-15. The earlier publication hold below applied during redesign; the owner has since authorized GitHub source publication. Use DELIVERY_STATUS.md for current authorization and release state.

## Assignment

Improve the visual design, interaction clarity and accessibility of the **whole existing application**, not only the portfolio homepage. Keep all user-facing copy in English. This is a working portfolio reference application with a real backend, not a marketing mockup or a production SaaS. Work in the existing source tree. Do not start a parallel implementation or publish GitHub/deploy publicly.

Read DELIVERY_STATUS.md first, then PRD.md for scope and ISSUE_LEDGER.md for engineering context. VERIFICATION.md contains historical version-specific evidence; do not treat every old check count as current. Independent business validation is deferred by the owner and must remain unverified.

## Start and inspect

From the application root:

```sh
npm ci
docker compose up --build -d --wait
```

Open `http://127.0.0.1:3100/portfolio`. The services are app/API, separate MCP tools and PostgreSQL. There is no `npm run dev` script. The default stack runs recorded fixtures without provider credentials. Keep loopback binding and existing database volumes. Do not run `docker compose down -v`, delete sources or sign off the original invoices for demonstration.

The owner's working installation already contains MFDA and Camden source snapshots. A clean source package intentionally contains neither that database nor raw PDFs. Empty-source states must be designed and remain useful. `npm run demo:real` fetches pinned MFDA originals and creates analysis/evidence indexes, without paid inference; run only when actual source reproduction is needed. Camden reproduction requires the separately held reviewed import JSON and original PDF folder, using `src/import-camden.ts`; do not fabricate replacement records. Do not redownload all 146 Camden PDFs, rerun 586 OCR pages, or call a model merely for design verification.

## Required page and state inventory

| Surface | Implementation entry | Required design coverage |
|---|---|---|
| Portfolio `/portfolio` | `src/portfolio.ts` | A concise project/value explanation, clear route to each demonstration, visual evidence-class labels and honest limits |
| Synthetic workspace `/` | `src/ui.tsx`, `src/style.css` | Case selection, recorded/live mode distinction, analysis progress, completed/failed runs, source documents, findings, per-finding acknowledgement, reviewer reason/key, save feedback, history and export |
| Original invoices `/real-reconciliation` | `src/real-reconciliation-routes.ts`, `src/real-review-browser.ts` | Original invoice/payment candidates, source field links/crops, unresolved linkage, paused analysis, selected-payment preview, required acknowledgements, reason and review result, errors and no-source state |
| Camden `/camden` | `src/camden-routes.ts` | Five original pairs; selected allocation versus gross check; other invoice rows; Finance Department scope control; three date meanings; sources/provenance; expandable model answers, strict failures; immutable JSON export; no-import and unavailable-service states |
| Charge diagnostic `/charge-diagnostic` | `src/charge-diagnostic-view.ts` | Invoice/quote comparison, source links, recorded response, reference checks, provenance and recovery/error state; no approval action |
| Evaluation `/evaluation` | HTML renderer in `src/server.ts` | Readable metrics, sample counts, task separation, latency/cost labels and limitations; no invented or combined accuracy score |
| Printable real workpaper | `src/real-workpaper.ts`; snapshot export route | Standalone offline readability, embedded source crops, selected snapshot/version, review history, print page breaks and missing/corrupt-crop notices |
| Synthetic workpaper | export handler in `src/server.ts` | Consistent readable HTML export; calculations, findings, evidence and reviewer metadata; browser printing |
| Document/evidence interaction | `src/ui.tsx`, real routes/browser script, evidence routes | Invoice/contract page inspection, source crops, repeated matches, full-resolution/original links, keyboard access and clear fallback |

**Important:** much of the app uses server-rendered HTML with inline CSS. Editing React/CSS alone will leave most pages unchanged. Inventory and update each renderer. Shared lightweight CSS/design tokens are welcome if they genuinely unify the surfaces and work offline in exported HTML. There is no requirement to migrate everything to React, introduce a router, or install a large UI library.

## Design direction

Build a calm, precise enterprise review workspace. Prioritize readable evidence and reviewer decisions over decorative dashboard density. Use coherent type scale, spacing, color tokens, borders, focus states and status badges across every surface. Provide a clear app navigation system and a return path from diagnostics/exports where appropriate. Strong visual hierarchy should tell a reviewer what is observed, what is uncertain, and what action is available.

Use responsive layouts: desktop evidence/decision panels may be side by side; narrow screens must remain usable without page-level horizontal overflow. Wide evidence tables may scroll within a labeled container. Long references, hashes and source URLs must wrap. Do not shrink financial amounts into unreadable text. Preserve distinctions using text/icons, not color alone.

Keep technical provenance available through progressive disclosure, rather than making framework names and long hashes the first thing a reviewer reads. A portfolio reviewer can still access architecture/evaluation context. Keep actual financial caveats close to the affected decision.

All controls need visible labels, keyboard focus, sufficient contrast and feedback. Maintain headings, table captions/headers and semantic landmarks. Respect reduced motion. Do not add a fake upload, login, integration connection, payment execution, active model run or analytics chart to make the app look complete.

## Product semantics to preserve

- Synthetic scenarios are explicitly synthetic. Recorded model output is explicitly recorded. Clicking a page is not a paid inference.
- MFDA has three selected invoices and an independent payment report with missing invoice references. A candidate is not an automatic match. Original cases remain unsigned unless the owner genuinely acts.
- A reviewer acknowledges **every** finding and records one invoice-level decision; server validation and authorization remain authoritative. Do not bypass these for a prettier flow.
- SQL review records, allocations, idempotency, stale-revision rejection and LangGraph recovery must remain unchanged.
- Camden is read-only. Invoice 10015 = $7,345 allocated within a $9,345 gross check. Invoice 10301 is Finance Department, not Spaceport. Preserve the FVI reference's date suffix. Supplier issue date, county row date and payment record date have distinct labels.
- Camden strict result stays 10/12. C3's reference ambiguity and C4's missing required supplier citation remain visible; agent-authored expectations are not independent financial ground truth.
- A receipt proves a recorded purchase, not automatically a contractual right to reimbursement. Partial-month arithmetic does not establish authorization. Matching payment records does not establish bank clearing.
- ContractNLI 9/12, PDF/OCR localization, one selected 6/6 charge probe and Camden 10/12 are different tasks. Do not combine them into one headline financial accuracy number.
- Immutable snapshot exports retain the requested snapshot ID, facts, hashes and review history. Offline workpaper images and content must remain available without external fonts/CDNs.
- Keep no-import and service/error states actionable. Do not hide them behind a spinner or replace them with fake data.

## Change boundaries

Primary scope: presentation renderers, CSS, layout, accessible copy, responsive behavior and tests that legitimately follow changed presentation. Preserve routes, API schemas, database schema, model prompts/outputs, provenance fingerprints, source checks, authentication and financial/workflow logic. If a necessary backend behavior change emerges, explain it separately and verify it; do not silently bundle it into a restyle.

Never read/print/copy provider keys into browser assets or deliverables. `api.env` is local and ignored. Keep reviewer/service keys separate. Do not replace meaningful tests with screenshots or weaken assertions merely because the layout changed. Existing accessible control names are useful behavior contracts; intentional wording changes require equivalent accessible labels and appropriate tests.

No new framework, paid service, live model call, source search or business expansion is needed for this assignment. Keep working files in the current repository and private deliverables outside it. No repository creation, commit, push, release, tenant/authentication buildout or public hosting is authorized.

## Thin-slice execution

1. Inspect the actual pages and propose one coherent visual direction briefly. Implement shared foundations and navigation across the surfaces.
2. Redesign the synthetic and original-invoice review journeys, including source inspection, progress/errors and completion feedback.
3. Redesign Camden, charge diagnostic and evaluation; retain evidence limits and failure visibility.
4. Restyle standalone workpapers and print output; complete responsive/accessibility checks and final affected verification.

Report observable progress as each slice finishes, along with remaining slices. Continue routine authorized work; ask only for a material unresolved product decision. Do not stop after the homepage.

## Verification and delivery acceptance

Use existing tests first. During development run only relevant quick checks. At the final handoff run:

```sh
npm run build
npm test
docker compose up --build -d --wait
npx playwright test
```

No paid inference is involved. Some browser tests restart app services and create explicitly synthetic records; allow tests to finish cleanup. Verify original public reviews were not created by the design exercise.

Walk the actual journeys: portfolio → case → analysis → evidence → required acknowledgement/reason → visible saved result → refresh/export → return. Demonstrate completed review with synthetic safety cases, not by approving public originals. Inspect MFDA and Camden populated states on the owner's existing database. Clean-source/empty state is a separate required check; do not wipe the owner's volume to obtain it. Use route injection or an isolated temporary database/Compose project if necessary.

For each major surface inspect at least desktop (approximately 1440 px) and mobile (390 px), plus keyboard focus. Inspect a failed analysis, no-source state, authorization/acknowledgement error and repeated/refresh outcome. Render and inspect printable workpaper pages after print CSS changes; confirm embedded crops and snapshot identity remain correct offline. Keep screenshot paths portable using Playwright `testInfo.outputPath()`.

Deliver:

- The changed existing application, not only mockups.
- Before/after captures covering every inventory surface, not only the landing page. Clearly mark states/screenshots that were not available.
- A brief change summary, actual commands/results, current runtime image identity, and any remaining limits. Historical tests do not validate a changed runtime.
- Updated design tokens/navigation notes and a refreshed five-minute walkthrough/video after the design is stable.
- No fabricated customer benefit, cloud CI success, production SaaS readiness or financial accuracy claim.

The functional source package handed over is a private review artifact. Its manifest hashes identify the starting files. Preserve the existing work and database; no destructive reset or publication is part of this assignment.
