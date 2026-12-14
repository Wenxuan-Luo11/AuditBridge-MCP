# Verification record

Current handoff status is maintained in [DELIVERY_STATUS.md](DELIVERY_STATUS.md). Entries below are historical checks for their stated versions; do not aggregate counts or infer cloud execution.
## Local results

- TypeScript checking and Vite production build passed.
- Nineteen unit checks passed for transaction boundaries, model response validation, embeddings, PDF extraction, unavailable evidence, and provider failures.
- Four Playwright checks passed against PostgreSQL and the MCP service. Coverage includes document inspection, decision persistence, export, authorization, duplicate/concurrent decisions, conflicting decisions, stale evidence, and application restart during human review.
- The ten-case fixture harness recorded 9/10 expected labels for the deliberately narrow rule baseline and 10/10 for predefined fixture classifications. The machine-readable result is evaluation-results.json.
- Production dependencies reported zero known advisories after removal of the flagged static file plugin.

## Reuse demonstrated

The evidence service and workflow communicate through the official MCP SDK. LangGraph and its PostgreSQL saver preserve the interruption across application restart. PDF.js checks the extracted evidence against the generated PDF page. pdf-lib generates the synthetic evidence files. PostgreSQL with pgvector executes the candidate retrieval query.

## Pending evidence

SiliconFlow DeepSeek-V4.1-Flash-1017 and Qwen3-Embedding-0.6B passed live integration checks. Twelve real ContractNLI documents with original human labels scored 9/12, with macro-F1 0.746. The original JEA PDF check located 11/19 human evidence spans and exposed corrupted character mappings. See real-evaluation-summary.json and real-pdf-extraction-result.json.

Complete real invoice/SQL reconciliation quality, corrupted-PDF fallback, a larger independently annotated retrieval corpus, and public GitHub Actions execution remain pending. The fixed external test sample is small, and model pretraining overlap is unknown.

The current deployment is a single local synthetic workspace with a demo reviewer identity. Broader tenant isolation and real customer documents need an explicit implementation scope.

### 2026-12-12 supplement

Build/typecheck and 28 unit checks passed after adding source eligibility and the word-level OCR uncertainty regression. The original SBC invoice runner recovered all three scanned pages and flagged each for review. It explicitly records ineligibility for complete business acceptance because its separate spend source is aggregate and from a different period. See real-invoice-source-result.json. This result measures ingestion/review signaling, not invoice reconciliation accuracy.

OCR image-only smoke and all five browser/API end-to-end checks passed after the runtime refresh, including persisted restart recovery. The newly displayed scanned-invoice limitation is included in the running evaluation page. The source pair remains ineligible; no full invoice/ledger reconciliation score was reported.

### 2026-12-12 — original invoice / independent SQL ledger verification

- Original sources: January MFDA packet invoice pages 45, 49 and 51; February packet actual expense report page 11. Both source pages were inspected, and the Ankura invoice and ledger were rendered and visually compared.
- Original source runner imported three public postings into actual PostgreSQL, read them through authenticated `get_real_payment_postings` using the official MCP SDK, compared three independently extracted original invoices and saved a SQL report snapshot.
- Observed result: one unique supplier candidate with equal amount; two unresolved invoice linkages. The invoice reference is absent from the source ledger. Printed due-date comparison is an observation requiring review. No automatic sign-off, fraud label, synthetic ledger, or paid model call.
- Build/typecheck and 32 unit checks passed. Six end-to-end checks passed locally, including the populated original-invoice workspace, page-specific source links and SQL snapshot export. Fresh CI checks its empty state because originals are not redistributed. The complete real review/sign-off journey remains unimplemented; only the separate synthetic workspace has that coverage.
- Screenshot: real-reconciliation-workspace.png. Real result: real-invoice-reconciliation-result.json. Public deployment and cloud CI have not run.
- Review: self-inspection checked amount-independent candidate selection, source version scoping, SQL parameters, field provenance and unresolved-linkage disclosure. No independent reviewer was used in this slice.

Final local image: auditbridge:local, sha256:794c78a8057afe8d73bc8279d5d2e02c469e50730467d8ef891039483f603543. Rebuilt app/tools/database reached healthy state with the original database volume retained. Fresh-image MCP verification passed: missing credentials rejected, three original SQL postings returned, unknown source version returned zero records. The populated real-data browser test passed again after recreation. Original invoice dates were rechecked against extracted original source pages after the date-parser adjustment. No public release was performed.

### 2026-12-12 — durable original-invoice review controls

Final local image `auditbridge:local`: sha256:486617f7c5c24dc5ecd0b4f25f14b73281e272ba4a3d8b674ae2da6d896adfda. Build/typecheck and 34 unit checks passed. Eight browser/API end-to-end checks passed on the updated local stack; OCR smoke passed. The new isolated synthetic scenarios verified selected-payment previews, required acknowledgements, save/refresh, application-restart persistence, identical retries, conflicting retries, stale snapshots, global payment conflicts, re-exported-file identity protection, concurrent allocations, request-evidence export and completed-snapshot feedback. Test fixtures were cleaned. A final read of the original public report confirmed zero review rows and signedOff=false. No original public invoice was automatically signed off.

The actual English review page was rendered and visually inspected in real-review-workspace.png. Real reviews use SQL transactions and database constraints, not the synthetic LangGraph's interrupt/resume graph. No actual payment is executed. Partial/consolidated payments and final-review reopening are unsupported. Scope and evidence source identities remain explicit. No independent code reviewer or public/cloud deployment was used in this slice. No paid provider request occurred.

### 2026-12-12 — real LangGraph / SQL recovery integration

Final local image `auditbridge:local`: sha256:23863576f7730b88dd7c16499a65a2b7019650f5384ebfff93a4e2ee173d7f2a. Build/typecheck and 38 unit tests passed. Eleven end-to-end tests passed on the rebuilt stack. New checks cover persisted real analysis, graph completion from an authoritative SQL review, a simulated crash after SQL commit but before resume, startup recovery, 12 concurrent analysis retries, source drift rejection and unchanged-review carry-forward. OCR smoke also passed.

The original public MFDA records were then actually analyzed through the authenticated MCP tool inside LangGraph. All three persisted with phase `awaiting review` and next node `human_review`. A further application restart retained all three interruptions. The final API read confirmed zero applicable original review records and signedOff=false. `real-workflow-result.json` records the source hashes, threads and scope. No model request or payment execution occurred. The actual Ankura page was rendered and visually inspected in `real-workflow-ankura.png`.

Review decisions and graph state are separate durable writes. SQL commits the reviewer decision and pending-sync flag atomically; startup/background recovery or an identical retry resumes the graph. Background recovery does not block API startup and uses a retry delay. Advisory locks use a separate small pool, preventing lock waiters from starving business queries. Unchanged duplicate snapshots can reuse a final review only when invoice facts, candidates and findings agree. No independent code review or public release was performed in this slice.

### 2026-12-12 — source-region indexing and reproducible public demo

Final local image `auditbridge:local`: sha256:a1fd785b3eea671226a128c35404e92654d2ad36279808d56b96226134f0f52e. Build/typecheck, 42 unit checks and 13 browser/API end-to-end checks passed. Selected-page OCR smoke passed with an image-only second page, verifying original page identity and word coordinates. The final original-source workflow check confirmed three persisted human-review interruptions and zero original review rows.

Source indexing verified both original packet hashes and located all 15 selected target fields in 16 occurrences. All unique actual crop positions were rendered and visually inspected. Native bounds remain approximate text runs; multiple matches and uncertainty stay explicit. Populated browser checks verified opening/closing panels, focus return, PNG hashes, bounds and payment-row overlays. Invalid IDs and missing regions fail safely. A wrong source PDF hash was rejected and left the successful index unchanged.

The actual two-PDF public download path of `demo:real` passed after a transient 90-second transfer timeout was handled by adding progress and a bounded five-minute limit. The verified source-cache `--offline` path also passed through import, analysis and indexing. Raw PDFs and source-crop screenshots are ignored/excluded from Git and image context. Crops are retained in PostgreSQL, not source images generated by AI. The command creates no reviews/payments and uses no paid model.

Current snapshot: 1a3460b3-87ba-4ee3-84e1-7b53719191ca. Current index: cd0233c6-e223-44a4-a74d-888185db8428. Evidence records are in evidence-index-result.json and real-demo-result.json. Developer screenshots evidence-invoice-total.png/evidence-payment-row.png are ignored; all field panels are under work/evidence-visual. Final regression restarts preserved the database-backed source assets and real workflow interruptions. Cloud CI, public release and independent business-label acceptance have not been performed. No independent code reviewer was used for this slice.

### 2026-12-13 — printable standalone real-source evidence pack

Local image: sha256:acc6de48e6e55371598239387ee732c07b342293763d1a3098cfe78513326c0e. Docker Desktop was stopped at resumption and was restarted through its CLI; existing database data was preserved. Build/typecheck and 45 unit checks passed. The full fourteen-test browser/API suite passed before the final print-only CSS change; the workpaper end-to-end test passed again on the final image. It verified script/form-free output, offline embedded-image loading, snapshot binding and unsigned state. Reviewed historical-snapshot export was checked on isolated synthetic records, without exposing the reviewer credential.

Actual public-source snapshot 1a3460b3-87ba-4ee3-84e1-7b53719191ca exported with 16 embedded original crops and zero reviews. Generated HTML works with all network requests blocked. Initial seven-page print layout had orphan crop pages; compact print metadata/margins reduced it to four A4 pages. All four final pages were rendered via Poppler and visually inspected. PDF has no forms or JavaScript. Files are in work/workpaper-review/real-source-workpaper.html and .pdf, outside the application repository/image context.

One print attempt coincided with the suite's intentional API restart and was interrupted; it was rerun sequentially after the restart tests, not treated as an application defect. Original source-review count remained zero. No paid model calls, cloud CI execution, public publication or independent code review occurred in this slice.

### 2026-12-13 — scan with selectable audit overlays

Source intake uncovered a false native-text success on Miami-Dade audit exhibit PDF page 49: 160 selectable characters were annotations, while the actual quote remained a raster. A synthetic scan-plus-overlay regression failed before repair. The shared extractor now inspects painted raster transforms, triggers OCR/review for an individual image occupying at least half the page, and preserves this review warning after OCR. The small-logo control remains native. This conservative heuristic does not guarantee completeness for tiled scans or vector outlines.

Five document tests passed after repair; seven related evidence/field-region tests passed. Typecheck and Docker build passed. An offline one-shot container using the modified extractor and original page 49 produced OCR with 1,985 characters, detected the underlying table body and retained mandatory review. Native mode now flags original pages 38, 40 and 49 while the text-only audit page 27 remains unflagged. Reproduction evidence and originals are outside Git under `work/real-payments/`; source qualification is in `evals/MIAMI_AUDIT_INTAKE.md`.

Rebuilt local image: `sha256:b7a26bdc8044c1efdc6013a992b1fef3c2874d6b0a71c4df518c5d9a6082bb87`. Refreshed only app/tools containers; database retained. Health, API and real workspace each returned HTTP 200; all three services are healthy. Snapshot remains `1a3460b3-87ba-4ee3-84e1-7b53719191ca`, with 3 invoices, 16 evidence regions, 0 reviews and `signedOff=false`. Full unit/E2E suites were not rerun; historical export evidence was reused because export code did not change. No paid inference, new original-case sign-off, cloud CI or independent code review occurred. All pre-existing uncommitted files were retained on `fix/raster-overlay-ingestion`; no commit or push was made.

### 2026-12-13 — real invoice/quote reasoning diagnostic

Final local image: `sha256:b1ebfb4595b10bf8850f2cc321c5ca5bde28f8fd9e020eecf91b0ecef6837dcd`. Source/input/reference/prompt fingerprints were frozen before inference in `charge-diagnostic-manifest.json`. One live response in `charge-diagnostic-result.json` passed the six checks; usage was 303 input and 191 output tokens, estimated $0.00016005 at the official uncached prices checked on December 13. The model found the labor-hour conflict, cited the invoice and quote, requested evidence and kept the disallowed amount null. Free-text rationale was also inspected against the reviewed source facts. This is a selected one-case diagnostic, not a financial accuracy rate or full contract/ledger acceptance.

`npx vitest run test/charge-diagnostic.test.ts`: 3 passed. Tests reject accidental answer fields, invented amounts, absent/fabricated citations and changed input/reference fingerprints. Docker build including typecheck passed. `npx playwright test e2e/charge-diagnostic.spec.ts`: 1 passed on the final image. It covers entry from the original invoice workspace, recorded-run/result text, source-page link, JSON output, no approval button or credential data, return to invoice review and unsigned originals. Desktop and 390px mobile views were visually inspected; no horizontal overflow was observed. A subsequent check-label wording change was rebuilt and the targeted journey passed again.

Offline reproduction in a separate output directory froze the same inputs without a provider request. Attempting to rerun against the existing result was rejected before credentials/network access, and manifest/result hashes remained unchanged. Missing/corrupt or mismatched display artifacts produce a visible 503 recovery message instead of a misleading result. Review of the new server/CLI paths found no request-time paid call, user-controlled file path, database write or credential serialization. No independent reviewer was used; this review does not certify external source authenticity.

Final read-only checks: health 200; recorded diagnostic passed; source snapshot unchanged at `1a3460b3-87ba-4ee3-84e1-7b53719191ca`; 16 evidence regions; 0 original reviews. Database volume retained. No full-suite rerun, commit, push, cloud CI or public release. Existing export evidence is reused only for its unchanged implementation. Full M3 acceptance still needs applicable executed fee terms/authorizations and independent transaction evidence.

### 2026-12-13 — final local portfolio gate

Final image: `sha256:fc38ab83846d646071750f0fc61ca506fe44b68f01138cfda546801daac929bb`. Local entry is `/portfolio`, linked from the synthetic header, original invoice workspace, recorded diagnostic and evaluation page. Four cards and a five-minute path separate source types, measured behavior and remaining business evidence. Clean-source recovery now links to recorded evidence and the overview without creating substitute transactions. The diagnostic browser test handles both imported and absent source states; the absent-source response is also verified through an isolated empty-database route test.

Final gates on this implementation:

- `npm test`: **51 checks passed** across 15 files.
- Docker build, including Vite and TypeScript: **passed**.
- Final-image `src/verify-ocr-smoke.ts`: **passed**, recovering text and word coordinates from an image-only PDF.
- `npx playwright test`: **16 passed**, including portfolio navigation, source inspection, diagnostic, authorization, allocation/concurrency, evidence mismatch, restart recovery and standalone historical workpaper export. Safety records remained isolated.
- Fixture evaluation: rules baseline **9/10**, fixture mode **10/10**; this is synthetic workflow behavior, not model accuracy. Result is retained outside Git in `work/real-payments/final-fixture-eval.json`. A PowerShell/npm invocation consumed the output flag; direct Node invocation produced the artifact. No application fix or live-model retry was involved.
- Desktop and 390px mobile portfolio screenshots were visually inspected after restart tests completed. Four cards are readable, with no mobile horizontal overflow. Images remain outside Git under `work/real-payments/portfolio-*.png`.

After all restart tests, health and portfolio returned 200; app/tools/db are healthy. The original source snapshot is unchanged: 3 invoices, 16 regions, 0 reviews, `signedOff=false`. The recorded diagnostic still passes its frozen checks. The credential file remains Git-ignored and excluded from the build context. No new paid model request was needed in this portfolio/final-gate batch.

Review scope: the new navigation, static portfolio page, missing-source recovery and source-aware test branch; existing review/export behavior was verified by the final suite. No independent code review was performed. No commit, push, cloud CI execution or public deployment occurred. `LOCAL_ACCEPTANCE.md` maps user journeys to evidence. Local portfolio packaging is ready for review with the disclosed M3 business-source gap; full real business acceptance is not claimed.

### Camden read-only extension — 2026-12-14

The verified image for this 2026-12-14 slice is `sha256:1cf73a0653a691299a82325ade219e017a776ce2a0f4e103f082c74384362255`. Production Vite build and TypeScript check passed. Targeted unit suite: 11/11 across Camden and source eligibility. Targeted browser journeys: 2/2 (Camden and portfolio). Actual application path is browser → official MCP SDK → get_camden_snapshot → PostgreSQL; imported five original source pairs after PDF hash/page-count verification. Repeat import is idempotent (one row, identical content hash). Actual recorded strict model diagnostic remains 10/12; no extra inference or score revision occurred. Desktop/mobile screenshots inspected; mobile width check passed. Existing invoice reviews: zero. Prior full unit/E2E results above are historical; this change used scoped verification.

The Camden page is a read-only source comparison, not contractual approval, bank clearing evidence, independent-label accuracy or automated consolidation. Import data and PDFs stay outside the source image; empty import state provides a portfolio return link. Reproduce with `node --import tsx src/import-camden.ts <reviewed-import.json> <original-pdf-directory>` inside the configured application environment, then inspect `/camden`.


## 2026-12-15 — independent redesign acceptance and public CI

Independent source review against the precise pre-redesign ZIP returned PASS: core rules, SQL, MCP, workflow and source-eligibility logic and all prior assertions were unchanged. Main-agent production build/typecheck, 58 units and 20 browser tests passed on local image sha256:83fc785f51d7f337ac2c19f1ed6c412bddf6230dffebf984332af2c9639ae850. Original workpaper's seven A4 pages and desktop/mobile UI samples were visually inspected. Actual local database query confirmed zero real invoice reviews and one Camden snapshot. OCR smoke passed.

The owner then authorized source publication. All 122 staged blobs matched the allowlist hashes. Public repository and README were fetched without authentication. GitHub Actions run https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/runs/49419038823 passed on code commit 61f8f0ee4c5766d9ac3801b8a8598c10941aadd5: 58 units, 20 browser tests, build, clean containers, OCR smoke and fixture evaluation. Evaluation artifact uploaded. Cloud branches without imported originals are not a substitute for the populated-source paths verified locally. Documentation-only follow-through does not change application code. No public SaaS, paid inference, original-case approval or independent business accuracy is claimed.
