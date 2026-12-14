# Engineering issue and decision ledger

Retrospective reconstruction, 2026-12-14. This is not a complete count of bugs or incidents. Entries distinguish observed defects, operational failures, preventive design and unverified evidence. Historical tests are dated evidence; a test count is not a count of bugs. No customer outage or independently measured time saving is implied.

Attribution: **Owner** means product direction, requirements or source contribution confirmed in chat. **Agent** means investigation, design detail, implementation and verification recorded in the project. Choosing an agent-recommended option is credited as an owner decision, not sole invention of the proposed mechanism. Unknown origins remain unknown.

## AB-001 — OCR silently changes a financial rate

- Kind/status: observed extraction defect; review-signaling fix implemented. General OCR correctness remains unproven.
- Observation: a scanned supplier invoice printed 18.5%; OCR produced 185%. Page-average confidence failed to reveal the low-confidence token.
- Cause: aggregate confidence concealed local financial uncertainty.
- Resolution: retain raw OCR, flag low-confidence words and request source inspection; do not silently replace the number with a guessed correction.
- Evidence: PROGRESS.md, 2026-12-12 scanned-invoice entry; VERIFICATION.md; `src/documents.ts`, `test/documents.test.ts`, `src/verify-real-invoices.ts`.
- Owner contribution: required real externally sourced evidence and selected original invoices plus independent ledger as the acceptance standard. Agent contribution: discovered the concrete error, added word-level review signaling and verified original pages.
- README angle: a readable OCR page is not evidence that a money/rate token is correct.

## AB-002 — Selectable annotations hide a missing scanned body

- Kind/status: reproduced ingestion defect; fixed with a conservative heuristic.
- Observation: a Miami-Dade audit exhibit had enough selectable annotation text to pass native extraction, while the actual quote body was a raster.
- Cause: text-length success did not measure document-content coverage.
- Resolution: inspect painted image transforms; a large raster triggers OCR/review, while a small-logo control stays native. Preserve the warning after recovery.
- Evidence: PROGRESS.md, 2026-12-13 intake/repair; `src/documents.ts`, scan-plus-overlay and small-logo tests in `test/documents.test.ts`.
- Owner contribution: insistence on real-source evaluation; no evidence the owner proposed raster detection. Agent contribution: source intake, root-cause reproduction, heuristic and regression.
- Limit: tiled scans and vector outlines are not guaranteed covered. Do not claim universal scan detection.

## AB-003 — Independent issuer records share one publication PDF

- Kind/status: reproduced source-metadata false rejection; fixed without accepting arbitrary same-origin transcriptions.
- Observation: official Camden PDFs bundle a supplier invoice and independently authored county payment rows. A blanket equal-hash rejection discarded useful source pairs.
- Cause: file independence was used as a proxy for issuer independence.
- Resolution: explicit bundled-source review requires different normalized issuer identities, distinct valid page sets, a common container URL, page bounds and documented review. Existing origin and transaction-linkage requirements remain.
- Evidence: `src/acceptance-evidence.ts`, six source-gate tests; `evals/CAMDEN_BATCH_2026-12-14.md`. The reported regression failed before repair.
- Owner contribution: supplied saved records pages and the official Camden URL; requested vendor-based batch acquisition. Agent contribution: detected the gate mismatch, designed page/issuer qualification and implemented the regression fix.
- Limit: metadata checks do not prove document authenticity or business correctness.

## AB-004 — Gross payment is not an individual invoice allocation

- Kind/status: real data-model hazard; read-only adapter implemented, approval deliberately not added. No claim of an observed incorrect production payment.
- Observation: invoice 10015 is $7,345 but check 10441 is $9,345 and also pays invoice 9951. Invoice 10301 is a Finance Department record, despite appearing in the Spaceport index. FVI invoice 001 needs its date suffix.
- Resolution: preserve selected allocation, other invoice rows, gross payment, scope and distinct date fields. Import five reviewed source pairs separately; do not force consolidated records into one-invoice/one-payment approval.
- Evidence: `src/camden.ts`, `src/camden-routes.ts`, `test/camden.test.ts`, `e2e/camden.spec.ts`; actual immutable source snapshot described in DELIVERY_STATUS.md.
- Owner contribution: locating/providing case material and questioning suitability and download logic. Agent contribution: original-page inspection, allocation/scope distinctions, strict amount comparisons, SQL/MCP adapter and checks.
- Limit: matching amounts does not prove fee entitlement or bank clearing. Reviewed fields are transcriptions, not unattended extraction output.

## AB-005 — SQL decision and graph checkpoint are separate commits

- Kind/status: preventive consistency design, not a confirmed customer incident.
- Risk: SQL can commit a review before workflow resume completes. A framework checkpointer alone does not make the business write and graph checkpoint atomic.
- Resolution: keep SQL decisions authoritative; pending-sync state, bounded recovery and retry timing reconcile graph execution after interruption. Guard duplicate, contradictory and stale reviews with transactions and constraints.
- Evidence: `src/real-review.ts`, `src/real-workflow.ts`, workflow/review tests; PROGRESS.md durable real-source execution entry.
- Owner contribution: chose the recommended per-finding acknowledgement plus invoice-level sign-off product behavior. Agent contribution: transaction/constraint and recovery implementation.
- README angle: durable agent execution and safe business side effects are related but separate responsibilities.

## AB-006 — Windows lock interrupts batch progress bookkeeping

- Kind/status: observed operational failure; batch recovered without repeating all acquisition.
- Observation: updating the download manifest hit a Windows file lock while PDFs had continued downloading.
- Resolution: validate cached originals, recover manifest state, retry lock-sensitive updates and explicitly record missing redirect provenance rather than invent it. Resume OCR by per-page cache with bounded image sizes.
- Evidence: Camden operational-recovery notes and private work manifests. 146 PDFs / 1,304 pages / 586 OCR pages completed; these are coverage counts, not accepted-case counts.
- Owner contribution: requested FVI and Capitol Resources batch scope. Agent contribution: acquisition, recovery and OCR scheduling. No evidence the owner designed the cache recovery.
- Process lesson: the owner challenged the half-hour download; relevance screening before download was not full content qualification. A sample-first feasibility check would have answered initial suitability faster.

## AB-007 — Two strict model checks do not pass

- Kind/status: retained diagnostic findings; not silently relabeled or retried.
- Observation: 10/12 strict checks passed. C3's binary reference said no while the model said not_determinable and correctly identified missing reimbursement authority. C4 omitted the required supplier-side citation despite the correct scope answer.
- Resolution: retain frozen expectations, exact output, citations and 10/12. Present reference ambiguity separately from missing evidence support. No independent financial accuracy claimed.
- Evidence: `evals/CAMDEN_BATCH_2026-12-14.md`; private frozen input/reference/result hashes and the imported source snapshot.
- Owner contribution: public source collection and explicit external-provider consent. Agent contribution: question/reference construction, probe execution, scoring and interpretation. Expectations were agent-authored, not owner or independent expert ground truth.

## AB-008 — Local path and stale release metadata break portability

- Kind/status: prepublication defects found by inspection; corrected in this cleanup.
- Observation: Camden screenshots used one Windows account's absolute output path; the bundle script hardcoded an old runtime image; PRD still said no Camden import.
- Resolution: Playwright `testInfo.outputPath`, one current DELIVERY_STATUS.md, canonical portable PRD.md, explicit deferred targets, runtime provenance read from release-evidence.json and generated-artifact exclusions.
- Evidence: `e2e/camden.spec.ts`, `scripts/prepare-review-bundle.ps1`, PRD.md and final source/archive checks.
- Owner contribution: explicitly requested autonomous release cleanup and a whole-app Astra handoff. Agent contribution: inspection, correction and verification.
- Accountability: the earlier screenshots/path and obsolete statements were introduced/left by the agent, not the owner.

## AB-009 — Independent business validation is unavailable

- Kind/status: evidence gap; deferred by owner, not a fixed software bug.
- Missing: independent judgment on transaction linkage, applicable fee terms/authorization, and reviewer workflow benefit. No real-customer time saving or financial accuracy rate is established.
- Action: keep limitations visible; continue bounded portfolio/design work. Reopen when qualified reviewers or sufficient original evidence are available. Do not fabricate labels or indefinitely block local delivery.
- Owner contribution: selected the stronger evidence standard earlier, then explicitly deferred unavailable human validation. Agent contribution: records qualified/unqualified evidence and narrows claims.

## How to maintain this ledger

For a material problem, add observation/reproduction, cause or unknown, action, verification, remaining limit and owner/agent attribution. Record preventive safeguards as preventive, not as bugs that occurred. Minor build/type corrections may remain in progress notes unless they teach a useful engineering lesson. Link existing evidence rather than copying full tool transcripts. Do not manufacture a precise historical bug total from this retrospective.

## Why the upstream skills do not replace this ledger

The installed package credits oil-oil/oil-dev-skills for development workflows and addyosmani/agent-skills for delivery methods; Superpowers is an additional methodological reference. The inspected oil bug-fix workflow requires root-cause investigation and recurrence checks. Addy's debugging skill requires preserving evidence, identifying causes and documenting verification. Addy's repository also has public GitHub issues. These observations do not establish a universal requirement to create a project-wide retrospective ledger in every downstream app. Repository-maintenance issues, per-fix debugging evidence and this app's learning/attribution ledger serve different purposes. We cannot conclude the upstream projects have no issue records.

Sources: [aipm-skills attribution](https://github.com/Wenxuan-Luo11/aipm-skills/blob/main/docs/changes.md), [oil-dev-skills](https://github.com/oil-oil/oil-dev-skills), [Addy debugging skill](https://github.com/addyosmani/agent-skills/blob/main/skills/debugging-and-error-recovery/SKILL.md), [example Addy issue](https://github.com/addyosmani/agent-skills/issues/110). Upstream content was inspected as evidence; no upstream skill or user-wide configuration was changed.


## Responsive evidence tables

Agent inspection measured 475 px document width on the 390 px original-invoice page. The wide payment table lacked a local scrolling container. The agent added a labeled keyboard-accessible region and verified a 390 px document width on the rebuilt page. The owner supplied scope and preservation constraints.
