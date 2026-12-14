# AuditBridge delivery progress

| Slice | Tool and observed result | Remaining work |
|---|---|---|
| Container and upstream integration | Docker Compose built and started the app, MCP service, and PostgreSQL with pgvector. All health checks passed. | Validate stack startup in public CI once a repository exists. |
| First review journey | Playwright Chromium passed the AB-104 flow. The reviewer opened contract evidence, recorded a decision, reloaded, and exported the evidence and decision as JSON. | Expand browser coverage to insufficient evidence and superseded revisions. |
| Model comparison | The local harness matched 4 of 5 labels with narrow rules and 5 of 5 with predefined fixture outputs. | Measure a live model on independently labeled, held-out cases. Seeded vectors currently demonstrate storage and query wiring. |
| Dependency verification | TypeScript/Vite build and two domain tests passed. The production npm audit reported zero known vulnerabilities after removal of the flagged static file plugin. | Keep dependency audit results current as the lockfile changes. |

Development updates identify the slice, relevant tool call, observed result, and next verification. The local demo uses synthetic documents and is accessible only through the loopback address configured in Compose.

## Latest verification

The OCR-capable deployment passed five end-to-end checks after the per-finding sign-off change. The backend rejects missing acknowledgement lists. Current verification totals are 23 unit tests, five browser/API checks, and the automatic image-only OCR smoke test. The next business-acceptance data standard is awaiting owner review.

The owner selected per-finding acknowledgement followed by invoice-level sign-off. The app now retains all numeric and contract findings, and the API rejects a sign-off with missing acknowledgements. Historical single-finding runs receive an explicit legacy finding acknowledgement.

Automatic PDF recovery raised the fixed JEA evidence-location result from 11/19 native exact matches to 18/19 exact matches plus one review candidate for an OCR list-marker error. Page and word coordinates are retained. The image-only automatic-OCR integration test passed in the OCR-enabled container. Twenty-three unit tests and TypeScript checks passed.

The real financial consistency check matched all 7,437 original PDF rows to the 9,076 original CSV rows loaded into PostgreSQL. All 1,639 additional SQL rows coincide with source-period coverage gaps. This is a payment-report comparison and does not establish original-invoice/independent-ledger reconciliation.

Five end-to-end checks passed on the healthy compact runtime, including the real-document evaluation page. The local Git repository was initialized, with api.env confirmed ignored. README now includes the architecture diagram, external real-data metrics, source attribution, and measured ingestion limitations.

The compact shared runtime image was measured at 151,449,050 bytes. Four end-to-end checks passed on that image. A real-document evaluation page is now implemented and is undergoing deployment verification.

The shared runtime image builds successfully and all three services become healthy. API and MCP now use auditbridge:local, and runtime dev dependencies are pruned. The original JEA PDF extraction test is reproducible with verify-real-pdf.ts. Nineteen unit tests and TypeScript checks passed after extraction was shared with the app.

The real evaluation summary reports 75% label accuracy, macro-F1 0.746, mean latency 1286 ms, and descriptive small-sample P95 2394 ms. Evidence macro precision is 0.640 and recall 0.729 across eight eligible cases. These metrics describe twelve NDA text examples, with no production SLO claim.

The shared PDF extraction function now serves both the app seeding path and original-document verification. A real six-page JEA NDA yielded page-local matches for 11/19 original human evidence spans. Inspection found corrupted character mappings. Cross-page concatenation did not recover the missing spans. The issue is recorded in evals/REAL_DATA.md. It remains a genuine ingestion limitation.

Real Qwen/Qwen3-Embedding-0.6B vectors (1024 dimensions) were generated for three demo clauses and persisted in pgvector. A live query vector passed through the MCP tool, selected the effective contract, and completed DeepSeek classification. This verifies integration on the synthetic demo corpus. It is not a real-corpus retrieval-quality result. Seventeen unit tests now pass, including embedding shape, ordering, and usage validation.

After C: disk exhaustion, free space was measured at 28.87 GB and the existing Docker stack recovered with its volumes intact. A live DeepSeek request through the MCP/PostgreSQL/LangGraph path succeeded. The configured provider is SiliconFlow, model deepseek-ai/DeepSeek-V4.1-Flash-1017.

External ContractNLI evaluation uses original human labels, twelve distinct official-test documents, a frozen source-hash manifest, and full document spans without gold-label prompts. Label accuracy was 9/12. At least one gold evidence span overlapped in 7/8 evidence-eligible cases. This overlap measure does not establish complete evidence recovery. Full real invoice/SQL reconciliation quality remains unmeasured.

Twenty successful generation calls in this session used 29,544 input and 380 output tokens. The uncached list-price estimate is $0.0046596 against the authorized $2.50 budget. The provider invoice is authoritative. Reports are saved as live-cost-summary.json and real-evaluation-results.json.

The local English demonstration was recorded under demo-video/. Analysis failure now has explicit UI feedback and an audit event. The clause evaluator contains six manually labeled development examples, with a keyword-rule baseline of 4/6. These are development labels and remain separate from any held-out evaluation.

The environment contains no MODEL_API_KEY or OPENAI_API_KEY and the local .env file is absent. Live provider evaluation is waiting for credential configuration and an authorized spending budget. Public GitHub publication has not been requested or performed.

Composer predictions were inspected in the app settings and were already enabled. No preference change was necessary.

The unit suite now passes 15 checks. Four end-to-end checks passed after the snapshot invoice change reached healthy containers. A stale-image test failure occurred when tests started before the rebuild completed, and passed after the container update. The expanded ten-case fixture evaluation records 9/10 rule matches and 10/10 predefined fixture matches in evaluation-results.json.

The model adapter now validates exact excerpts, handles unsupported output as unknown, and returns model name, latency, and provider token usage. Live workflow evidence retains these fields for export. Six unit tests passed, including mocked provider success, missing usage, unsupported evidence, malformed JSON, and provider failure. No paid provider request was made.

Playwright ran two tests successfully against the local Compose stack. They covered the browser review/export journey and concurrent review deduplication, unauthorized review rejection, and conflicting-decision rejection. The earlier restart exercise left AB-108 durably reviewed. Live model accuracy, real embeddings, model usage accounting, held-out evaluations, and evidence-revision browser coverage remain pending.

## Connection diagnosis

The host supports disconnected S0 standby. AC idle sleep was changed from 60 minutes to disabled and verified with powercfg. Battery idle sleep remains 3 minutes. This removes one known interruption mechanism. No evidence currently establishes the cause of the recurring Codex reconnect display. A sandbox loopback request failed with socket permissions while the same health request succeeded with approved host access. This is a tool permission boundary. App logs and transport diagnostics are still needed to attribute reconnects.

## 2026-12-12 — M3 source eligibility and scanned-invoice regression

The owner confirmed original invoice plus independent same-transaction ledger as the full business acceptance standard. Added a reusable metadata eligibility check and tests rejecting payment reports, transcription/generated counterpart rows, aggregate spend and absent linkage. Eligibility alone cannot prove authenticity or business correctness.

Downloaded three original redacted supplier invoices from San Bernardino County procurement attachment 360136 and separately published 2024 spend attachment 360139. The invoices are dated 2025/2026, transaction identifiers are obscured, and spend is aggregated: full business acceptance remains unmet. No raw originals are redistributed. The recorded result is real-invoice-source-result.json.

Visual review exposed a genuine OCR failure: printed 18.5% became 185% while page-average confidence omitted a warning. Added word-level uncertainty detection, retaining raw OCR and requesting visual inspection rather than correcting numbers. All three original pages now extract through OCR and require review. The live evaluation page discloses this failure and the outstanding source-data requirement. Build/typecheck and 28 unit checks passed. No paid provider calls were made in this slice. Changes were copied into the existing local container; its immutable image needs rebuilding before fresh-image delivery.

## 2026-12-12 — MFDA original invoice-to-SQL slice

Acquired January original supplier invoices and February independently authored actual check postings from official MFDA board packets. Visual inspection confirmed the Ankura invoice and ledger source page. A source-specific adapter imports three original payment postings into PostgreSQL and compares three original invoices against database-read facts. Results: one unique supplier candidate with equal amount (Ankura), two ambiguous invoice linkages (Dorsey), and a printed-due-date observation requiring review. Missing ledger invoice references remain explicit. No synthetic source records or paid model calls were used.

Added the English `/real-reconciliation` workspace, source-page links, SQL snapshot API/export, and counterfactual tests that prevent amount agreement from resolving ambiguous linkage. Actual review/sign-off for real cases remains a subsequent slice; these snapshots are unsigned. Source inspection is performed by Codex and must not be presented as an independent human business label.

## 2026-12-12 — real invoice review implementation

The original-invoice workspace now supports explicit payment selection, server-computed selected-payment findings, acknowledgement of every finding, and one invoice-level review decision. PostgreSQL retains the reviewer, reason, selected payment, exact acknowledged findings and time. Request evidence remains incomplete. Identical retries return the existing review; contradictory retries and stale snapshots are rejected. Final allocations are protected by database constraints, including a stable payment identity across re-exported ledger files. The current source namespace assumes one authority per publisher origin; a multi-tenant deployment needs explicit authenticated authority IDs.

This real-source review is a deterministic PostgreSQL transaction workflow. The existing synthetic agent still uses LangGraph/PostgresSaver; real reviews have not been presented as that graph's interrupt/resume journey. No actual payment is initiated. The MVP supports one invoice to one payment. Partial/combined payments and reopening final reviews remain outside this slice.

Safety tests create and clean explicitly synthetic isolated snapshots, preserving the original public invoice records unsigned. The first targeted browser checks passed. Final image/regression checks are recorded separately when completed.

The repository also includes REUSE.md: 12 grouped open-source capabilities, concrete integration points, and a rough 5–15 developer-day net saving estimate. There is no measured token baseline.

## 2026-12-12 — durable real-source execution

Added real-workflow.ts using the existing LangGraph/PostgresSaver and official MCP SDK. Each snapshot/invoice gets a stable thread. Analysis reads source-version postings through MCP, verifies them against the immutable snapshot, then interrupts for human review. A committed SQL review is the only authority for completion. An outbox-style pending flag, bounded recovery batches and retry delay recover the SQL-commit/graph-resume gap without blocking API startup.

Session advisory locks use a separate small connection pool to prevent waiting graph retries from exhausting business-query connections. Existing final reviews can carry across an unchanged duplicate snapshot only when source versions, invoice facts, candidates and findings agree. A changed fact or finding cannot inherit that review silently. The UI and JSON export expose workflow phase and thread identity.

Targeted tests passed for SQL-before-resume restart recovery, 12 concurrent analysis retries, source drift rejection, and the previous review/allocation safeguards. Final image-wide checks and actual public-source paused threads are recorded after verification. No real invoice review or payment was executed automatically.

## 2026-12-12 — source regions and one-command real demonstration

The original-invoice workspace now opens raster crops with approximate native-text/OCR bounds. Fifteen selected fields locate to sixteen occurrences, preserving the repeated Ankura amount. Financial punctuation/signs stay significant. Indexes are tied to verified source hashes and immutable runs, and failed/missing locations never become fabricated evidence. All unique selected crop positions were visually inspected, and the original source-page links remain accessible.

`npm run demo:real` now reproduces pinned public-source downloads, Docker startup, PostgreSQL/MCP reconciliation, LangGraph review pauses and source-region indexing. Both the actual network-download path and the cached `--offline` path passed. No source PDFs or source-crop screenshots are bundled into the image; crop pixels persist in the database. Original invoices remain unsigned, with zero paid model calls in this slice.

Final local verification: build/typecheck, 42 unit tests, 13 end-to-end tests, selected-page image-only OCR smoke and original-source paused-workflow checks passed. Fresh CI uses empty-source branches unless originals are imported; populated source-crop interaction and visual checks were performed locally. Independent transaction labels and broader source-format coverage remain open.

## 2026-12-13 — standalone real-source workpaper

Restored Docker Desktop and the existing stack after finding the engine stopped; retained the database volume and original paused cases. Added snapshot-specific JSON/HTML export, with committed reviewer records, unresolved findings, source-page links, hashes and embedded PNG crops. Embedded image hashes are verified; corrupt crops are omitted with an explicit notice. Export contains no credential/approval form/script and remains readable without the app/network. A prior snapshot does not silently switch to the latest report.

Build/typecheck and 45 unit checks passed. Fourteen browser/API tests passed, including offline workpaper images and reviewed historical-snapshot export. A subsequent print-only CSS adjustment was checked again with the targeted workpaper journey. The actual original-source document was printed to four A4 pages and every page rendered/visually inspected. Original invoices remain unsigned; no model calls or payment execution occurred.

PORTFOLIO_WALKTHROUGH.md explains the five-minute demonstration, reuse and limits, including the distinction between exact-field MFDA reconciliation and separately tested model-assisted contract interpretation. The PRD header now reflects existing L2/L3 authorization and the delivered npm packaging rather than stale pending-approval/pnpm wording. Broader independent semantic/business acceptance and public CI/release remain open.

## 2026-12-13 — audit-first source intake and ingestion repair

The initial MFDA source gap did not close M3. Continued with an audit-first search and acquired Miami-Dade original invoice/quote exhibits plus an independent audit finding. The candidate requires annotation/label isolation and verified applicable terms/ledger evidence before full business acceptance; no accuracy was measured. See `evals/MIAMI_AUDIT_INTAKE.md`.

This source reproduced a real extraction failure: selectable audit annotations hid missing scanned quote text. Added a failing regression, then changed the shared extractor to detect large painted rasters, request OCR/review, and retain the warning after recovery. Five document tests and seven evidence/region tests passed; typecheck/build and actual-source offline OCR passed. Updated the existing local app/tools image, preserved the database and confirmed healthy endpoints, the same source snapshot, 16 regions and zero original reviews. No provider calls, full-suite reruns, commits or publication. Continue under existing authorization when a source candidate fails; diagnose the failed gate, choose the next scoped experiment and keep qualification separate from business accuracy.

## 2026-12-13 — recorded real charge-interpretation journey

Frozen reviewed invoice/quote facts and independent-audit reference mapping in separate artifacts before a single live request. The response identified conflicting labor hours, cited both source records and requested more evidence without inventing a disallowed amount. All six pre-frozen checks passed. Usage was 303 input and 191 output tokens (uncached list-rate estimate $0.00016005). The categorical mapping is agent-authored from the published OIG finding; no additional independent human annotation or population accuracy is claimed.

Added `/charge-diagnostic` and its JSON endpoint. The original invoice workspace links to the recorded result, source-page references, audit comparison, provenance and remaining evidence. The view verifies source/input/reference/prompt fingerprints and fails closed if artifacts drift or are unavailable. It has no review/sign-off action and makes no live requests. Three targeted unit checks cover answer exclusion, unsupported amounts/citations and provenance drift. Actual browser entry → inspect → return passed, with original cases still unsigned; desktop/mobile views were inspected with no horizontal overflow. Reproduction defaults to no provider call, protects existing results and supports a separate output directory. No commit, push or public release occurred. Full executed-contract/independent-ledger M3 acceptance remains open.

## 2026-12-13 — local portfolio packaging and final gates

`/portfolio` is now the primary reviewer entry, with a five-minute route through original invoices, recorded real charge reasoning, synthetic decision flow and separate evaluations. Return links connect the workspaces. Source-absent users receive explicit missing-source feedback and working paths to recorded/synthetic evidence. Corrected the diagnostic browser test's populated-source assumption so the test also supports clean CI workspaces. Roadmap, product review and walkthrough now reflect current implementation instead of superseded pending choices.

Final local gate passed: 51 unit checks, 16 browser tests, build/typecheck, image-only OCR smoke, rules baseline 9/10 and fixture behavior 10/10. Desktop/mobile portfolio views were visually inspected. Final image is `sha256:fc38ab83846d646071750f0fc61ca506fe44b68f01138cfda546801daac929bb`; all services are healthy. Original snapshot, 16 regions and zero unsigned-case reviews remain unchanged after restart tests. See `LOCAL_ACCEPTANCE.md` and `VERIFICATION.md` for journey mapping and limitations.

Local implementation, presentation integration and final verification are complete for a reviewable portfolio. Full real business acceptance remains open for qualifying applicable terms, authorization and independently reviewed transaction evidence; it was not waived. Publication is a separate destination/authorization decision. No new paid call, source substitution, commit, push or public release occurred in this batch.

## 2026-12-14 — private review bundle and release prerequisites

Reused the final runtime verification rather than running the same checks again. A bounded audit-source supplement did not establish a qualifying original invoice/terms/independent-ledger set; see `evals/SOURCE_SUPPLEMENT_2026-12-14.md`. No new provider request or financial claim was made.

Prepared an allowlisted source-review ZIP with 101 source files and a manifest. All 102 archive entries were verified by SHA-256; configured provider-credential matches were zero. Original PDFs, source caches, installed dependencies, recordings, screenshots, local database contents and Git history are excluded. The script and release proposal are in `scripts/prepare-review-bundle.ps1` and `RELEASE_PREPARATION.md`. The ZIP/report are delivered in the current continuation workspace's outputs directory, not published remotely.

Publication has a concrete owner dependency: no Git remote or selected project-code license exists. Connected-account repository searches did not identify an AuditBridge or MCP destination under the owner. The next step requires a destination/visibility decision; private review without assigning an open-source license can be kept separate from later public licensing/hosting. All application files and the existing verified local image remain unchanged; no commit/push occurred.

## 2026-12-14 — owner-supplied seven-file contract evaluation

Inspected the owner's seven HTML originals without changing them. Files 1–3 form an explicit Augmedix/IDS SOW/addendum/replacement chain; 4–7 are separate service contracts/SOWs. All are useful rule-side documents, while none supplies an issued invoice plus independent same-transaction ledger. Evaluated them as contract-only development probes instead of fabricating transaction records.

Executed five frozen model requests, covering 17 checks; all passed with exact source citations. Usage was 4,280 input / 1,272 output tokens, estimated $0.0014052. Expectations were agent-authored before inference and remain separate from inputs; no independent financial accuracy is claimed. Original hashes, encoding and five rendered source regions were checked. The private HTML report and JSON artifacts are in the continuation workspace outputs; see `evals/USER_SUPPLIED_CONTRACTS_2026-12-14.md`. No runtime code, application database, review state, public bundle or original Desktop file was modified; no repeated application suite was needed.

## 2026-12-14 — Camden batch sources and independent payer evidence

Owner files 8–11 were saved versions of the official records index. Followed all FVI and Capital/Capitol Resources links, including spelling variants: 146 PDFs, 1,304 publication pages and 586 OCR pages completed. Produced source manifests, full CSV/JSON inventory and two hash-verified original-source archives. Five visually reviewed original invoice/county allocation pairs passed the revised source metadata gate and decimal-safe amount comparison. Two consolidated checks and one Finance Department scope-control record show why gross totals or shared vendor names must not drive automatic linkage. See `evals/CAMDEN_BATCH_2026-12-14.md`.

Repaired the same-container metadata false rejection without weakening independent-origin requirements. Regression failed before repair; six targeted checks and typecheck passed afterward. Original MFDA reviews/database remain untouched; no Camden transaction was imported or approved. Financial semantic probe payloads were frozen, but external transmission was rejected by automatic approval review pending explicit financial-payload/provider consent. No external request or model cost occurred in this batch. Local report and archive work completed despite that block.

The owner subsequently explicitly authorized the financial excerpts to SiliconFlow. Executed five requests: 2,049 input / 992 output tokens, estimated $0.00090255. Strict frozen checks passed 10/12, with exact citations for all 12 answers. One mismatch reflects binary/reference ambiguity about unestablished reimbursement entitlement; another omits the supplier citation required by a two-sided evidence policy despite a correct scope answer. Original references and failed strict checks remain unchanged. The batch report/summary now contain actual results instead of the earlier pending-consent state. No application import or business sign-off occurred.

## 2026-12-14 — Camden read-only application acceptance

Added `/camden` and `/api/camden`, linked from `/portfolio`. Five visually reviewed public supplier/payer pairs are imported as an immutable PostgreSQL snapshot and fetched through official MCP SDK tool `get_camden_snapshot`. This is a separate read-only comparison, with no review or allocation writes. Selected allocation rows, gross consolidated checks, supplier dates, county row dates and scope controls stay distinct. Original source/page links, source hashes and the recorded 10/12 strict diagnostic are visible; failed checks are retained. The whole 146-document corpus is not presented as validated transactions.

Verified: 11 targeted unit tests (5 Camden, 6 source-gate), TypeScript/production build, and 2 targeted browser journeys (Camden + portfolio); desktop/mobile screenshots inspected with no horizontal overflow. Actual PDF hashes/page counts checked before import. Reimport yielded the same ID/hash and one snapshot row. Existing original invoice reviews remain zero. No new model requests, downloads or OCR were required.

Verified image: `sha256:1cf73a0653a691299a82325ade219e017a776ce2a0f4e103f082c74384362255`. Snapshot: `camden-b1f1b8a1b4a199211f162672`, content hash `b1f1b8a1b4a199211f162672359f42c1a158f07ededbfbc2c6fc6fd7c75ebce8`. Earlier full-suite counts are historical, not rerun results for this extension.

Remaining: summarize unresolved applicable-contract/entitlement evidence and prepare a concise interview walkthrough. Consolidated payment approval and independent business labeling remain outside this read-only capability. No remote publication was performed.

Follow-through: completed the evidence-conclusion and five-minute interview-walkthrough slices in the continuation deliverable `CAMDEN_APP_ACCEPTANCE_2026-12-14.html`, alongside the actual exported app JSON and desktop/mobile captures. It explains the predownload index screen versus postdownload qualification, the selected-case limits, a plain-LLM comparison, and unresolved contractual applicability. The bounded local Camden delivery is complete; independent business validation is the remaining substantive evidence stage, not a missing implementation claimed as completed.


## 2026-12-14 — prepublication cleanup and whole-app design handoff

Owner explicitly held GitHub publication and deferred unavailable independent business validation. Replaced machine-specific screenshot paths with testInfo.outputPath, excluded generated local captures/reports without deleting evidence, created canonical PRD.md and current DELIVERY_STATUS.md, updated the roadmap/acceptance/release instructions and corrected obsolete Camden import status. The bundle reads version evidence from release-evidence.json rather than a hardcoded prior image. OpenAPI, lint and production identity gaps remain explicit, not relabeled implemented.

Reconstructed nine material issues/decisions with source-backed owner/agent attribution in ISSUE_LEDGER.md; this is not a complete historical bug count. Reviewed the original project chat's 27 user turns and current conversation, not unrelated private chats. Private PROJECT_MEMORY.md records the owner's product pivot, real-data insistence, chosen acceptance/review policies and contributed source materials separately from agent implementation.

ASTRA_HANDOFF.md covers every surface, synthetic/original-invoice review, Camden, charge diagnostic, evaluation, source inspection, empty/error/progress/completion states and offline printable workpapers. Presentation work must preserve financial semantics, original unsigned cases, authentication and persistent review safeguards. No agent was delegated, repository created, commit/push performed or provider called.

Final cleanup source checks: production build/typecheck passed; 58 units across 16 files and 2 targeted browser journeys passed. Local documentation-link check: zero broken links. Runtime application behavior remains on the previously verified Camden image; cleanup edits affect documentation, test output paths, ignores and packaging, not runtime logic. Private package extraction/build checks are recorded in the continuation handoff report.


## 2026-12-15 — redesign acceptance and source publication authorization

The owner reviewed the Astra delivery and authorized GitHub publication after acceptance, superseding the earlier hold. Independent read-only source review against the exact pre-redesign ZIP returned PASS: core financial/SQL/MCP/workflow/source rules and prior test assertions are unchanged. Main-agent production build/typecheck, 58 unit tests and all 20 browser tests passed. Seven original-workpaper print pages and desktop/mobile UI samples were visually inspected. See RELEASE_ACCEPTANCE.md.

Publishing only the reviewed allowlist to Wenxuan-Luo11/AuditBridge-MCP. README includes two local UI screenshots and explicitly discloses no granted project-code license, no hosted SaaS and deferred business validation. The GitHub connector cannot create repositories; the existing authenticated Git credential manager is used for the authorized official GitHub API and Git transport without printing credentials. Actual remote/CI outcome remains to be recorded.


Publication follow-through: public source and README are accessible anonymously at Wenxuan-Luo11/AuditBridge-MCP. Initial code commit 61f8f0ee4c5766d9ac3801b8a8598c10941aadd5 passed real GitHub Actions run 49419038823 (58 units, 20 browser tests, production build, clean containers, OCR and fixture evaluation). The evaluation artifact exists. The following documentation-only commit records measured results and supersedes old hold/no-cloud wording; application code is unchanged. No project license grant or hosted SaaS is implied.
