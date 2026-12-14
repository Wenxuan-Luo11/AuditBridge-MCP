# Product review — current implementation and remaining decisions

Current status: see [DELIVERY_STATUS.md](DELIVERY_STATUS.md). Dated sections below retain historical product reviews and are superseded where later implementation differs.

## Milestones

M0 established runtime compatibility. M1 delivered the case-to-review-to-export journey. M2 connected the live model and real embeddings. M3 is active, covering original-document ingestion, evidence quality, real-data evaluation and review completeness. M4 packages the verified local release, public repository checks and portfolio explanation.

## Capabilities and next improvements

| Capability | Current implementation | Evidence and next improvement |
|---|---|---|
| PDF ingestion | PDF.js text extraction, suspicious-text detection, local Poppler rendering and Tesseract fallback | One original JEA contract improved from 11/19 exact page matches to 18/19, plus one explicit review candidate. Broaden the original-PDF regression set before generalizing detection thresholds. |
| Evidence localization | Hash-verified source crops, native text-run/OCR word positions and in-app overlays | 15 selected MFDA fields locate to 16 occurrences; repeated values remain explicit. More source layouts and an independent field-location test set are still needed. |
| Contract interpretation | DeepSeek classifies conditions and returns exact source quotations | External NDA inference scored 9/12. Improve on development data and evaluate a fresh sample after changes. |
| Transaction checks | Deterministic quantity, unit-price, arithmetic and approval-timing checks | The current change retains all findings instead of stopping at the first discrepancy. |
| Review and sign-off | The owner chose per-finding acknowledgement followed by invoice-level sign-off | The API rejects missing acknowledgements. This MVP records an invoice-level disposition and explicit acknowledgement of each finding. Per-finding independent dispositions remain a future decision. |
| Persistence | PostgreSQL records and LangGraph checkpoints | Concurrency, stale evidence and restart recovery have automated coverage. |
| Real financial data | Original MFDA supplier invoices and independently authored actual payment postings pass through PostgreSQL/MCP; Cambridge PDF/CSV reports provide a separate cross-format check | The MFDA sample has one unique supplier candidate and two unresolved invoice linkages. No independent transaction-label accuracy or three-way invoice/PO/receipt acceptance is claimed. |

The actual financial check matched all 7,437 PDF rows against the 9,076 original CSV rows stored in PostgreSQL. The 1,639 extra CSV records coincide with missing period 9 and incomplete period 12 coverage in the PDF. This source-coverage difference should produce an insufficient-evidence task rather than a fraud claim.
| Reuse and delivery | Official MCP SDK, LangGraph/Postgres saver, PDF.js, Poppler, Tesseract, csv-parse and pgvector | Keep upstream versions, license attribution and direct integration tests visible in the repository. |

## Product choices to review together

The immediate priority is preventing missed issues and preserving evidence quality. A high OCR confidence score cannot establish the correctness of a legal condition. The reviewer must be able to inspect the original page.

For the first real end-to-end business acceptance, preserve the original source relationships. A real invoice paired with generated order rows must be labeled as a mixed real/synthetic test. Original matched documents plus original structured records give stronger evidence but are harder to obtain publicly.

The owner selected original invoices plus independently sourced same-transaction ledger evidence on December 12. This evidence standard remains unchanged. MFDA source records demonstrate the workflow while leaving invoice linkage for explicit human judgment. The additional charge diagnostic is a narrower reasoning experiment; it does not replace the required financial source relationships.

## Release path

Finish OCR and review-completeness regression checks, reproduce the real financial-data comparison, and record unresolved data coverage. Then validate an original linked invoice case with independently checked labels. M4 should present the complete demo, measured task-specific results, failure cases and implementation tradeoffs. Public deployment and repository publication require their own destination and authorization.

## Confirmed acceptance decision — 2026-12-12

The owner selected **original invoice plus an independently sourced ledger for the same transaction**. This replaces the pending evidence-standard choice above. A payment report in PDF and CSV, an invoice transcription, generated SQL rows, and aggregate spend are ineligible substitutes. Preserve both source hashes and original locations, the transaction linkage explanation, and the identity of the person who checked that linkage. Metadata eligibility alone does not establish reconciliation accuracy.

New source work found three redacted original supplier invoices in San Bernardino County procurement attachment 360136. Attachment 360139 is 2024 monthly aggregate spend; the invoices are dated 2025/2026 and identifiers are obscured. This pair is useful for OCR regression, but fails the selected business acceptance standard. No full business-acceptance claim is made.

## 2026-12-12 — confirmed review choice implemented for real-source cases

The selected per-finding acknowledgement and invoice-level sign-off flow is now implemented in the original-invoice workspace. Selecting a source payment recomputes findings on the server. Reviewers must acknowledge those findings, provide a reason, and use the reviewer credential. Saved reviews persist in SQL and are included in workpaper exports. Source-payment allocations are unique across snapshots and re-exported files within the current single-authority-per-origin scope. This is a review record, not payment execution.

The real-source control flow currently uses PostgreSQL transactions rather than the synthetic LangGraph graph. Request evidence leaves business acceptance incomplete. One-to-one payment mapping is supported; combined/partial payments and final-review reopening require a later product decision and implementation. Original public cases remain available for actual owner review and are not automatically signed by the test runner.

## 2026-12-12 — real cases now use durable LangGraph execution

This supersedes the earlier note that real cases only use a SQL control flow. Real-source analysis now reads MCP evidence inside LangGraph, persists a human-review interruption in PostgreSQL, and completes only from an authoritative committed review. SQL continues to enforce acknowledgements, stale-snapshot checks and payment allocation. The graph and SQL write are not one atomic transaction: pending-sync recovery handles interruption between them. The real workflow has its own graph definition while sharing the existing framework and checkpoint storage.

Actual public cases still require a human's source-linkage judgment. Running analysis pauses them for review; it does not sign them off. Source coverage, broader independent labels, evidence-region highlighting and portfolio packaging remain open.

## 2026-12-13 — current local portfolio acceptance

Source-region highlighting and historical standalone workpapers are implemented and verified. A new ingestion regression catches scanned source bodies that were obscured by readable audit overlays. The recorded real invoice/quote diagnostic uses isolated source facts and audit-reference labels, with all six checks passed on one live response. It requests evidence and does not invent an exact disallowed amount.

`/portfolio` now provides the reviewer's entry and explains the distinct evidence classes. It connects original invoice inspection, the recorded diagnostic, synthetic decision flow and separate evaluations. A clean workspace retains honest missing-source feedback with routes to the recorded example and portfolio overview. Full applicable-contract and independent-ledger acceptance is still open; local packaging does not waive it. See `VERIFICATION.md` for final version-scoped checks. Public CI, publication and deployment remain unexecuted.

## Source-region navigation and reproducible public demo

Selected original fields now open hash-verified source crops with approximate native/OCR bounds. Fifteen target fields locate to sixteen occurrences, preserving the repeated Ankura amount. Both public-download and verified-cache demo paths have passed locally through import, persistent analysis pause and indexing. This completes the selected-sample navigation slice; independent business labels and broader semantic/format validation remain open. No original invoice was automatically signed off.
