# Real invoice-to-ledger slice — MFDA

Goal: ingest original supplier invoices from the January 2025 board packet and separately authored actual payment postings from the February packet into PostgreSQL; compare independently extracted fields and show persisted evidence in the English app.

Scope: three original invoices (Dorsey 4034799/4042459, Ankura CI-130582), every posting for those suppliers in the January expense report, source hashes and original page URLs. Reuse PDF.js, pg, existing API and rendering conventions. Keep raw originals outside the repository. No paid model calls, no fabricated counterpart records, no modifications to existing synthetic cases.

Matching: supplier plus explicit shared invoice reference when available. Without a shared reference, return a unique supplier candidate for review; multiple payments remain ambiguous. Do not select by matching amount, which could conceal discrepancies. Compare amount only after candidate selection. A printed due-date comparison is an observation, not a contractual violation.

Checks: source visual inspection, deterministic parser/candidate regressions, original-PDF runner through actual PostgreSQL, persisted row counts, app endpoint and browser journey. Preserve pending linkage review and missing references; do not claim automated business sign-off, fraud detection accuracy, or a full ERP connector.

# Real-source review slice

Implement per-finding acknowledgement and invoice-level sign-off for imported real cases. Reviewer explicitly selects a source payment; selected-payment amount/date findings are recomputed server-side before signing. Request evidence remains a recorded incomplete outcome. Reuse Fastify/Zod, PostgreSQL transactions, existing reviewer credential and deterministic reconciliation logic. Do not execute payments or modify original source facts.

Persistence: immutable report snapshots; reviews reference snapshot and invoice. Serialize review writes with snapshot row lock and source-payment allocation constraints. Allocate a payment globally by ledger source hash, check and supplier, preventing conflicting allocations across imported snapshots. The same source invoice also receives at most one final review. Reject stale snapshot submissions, missing acknowledgements, unlisted checks, incompatible retries and conflicting allocations. Identical retries return the saved result.

MVP boundary: one invoice to one payment. Partial and consolidated payments require additional evidence; do not silently support them. Test writes must use explicitly labeled isolated test snapshots, never sign off the original public invoice records automatically. Browser verification covers selection, acknowledgement, save, refresh and export. Leave actual original cases for the user's review.

Stable payment allocation additionally uses publisher origin, check number, payment date, normalized supplier and currency, so re-exporting the same payment under a new file hash does not bypass the constraint. Publisher origin is the current single-authority namespace; an enterprise multi-tenant connector must supply authenticated authority IDs.

# Durable real-source workflow slice

Goal: one persisted LangGraph thread per snapshot/invoice, MCP-backed analysis, explicit human-review interrupt, then completion only from an already committed SQL review. Keep SQL allocation and acknowledgement constraints authoritative.

Recovery contract: graph execution is serialized with a PostgreSQL session advisory lock. Save SQL review first; mark workflow synchronization pending in that transaction. Resume the graph from the authoritative review row. If the process stops between SQL commit and graph resume, startup/background recovery or an identical review retry finishes synchronization without creating a second review. Failed MCP evidence comparison cannot authorize a new review. Snapshot candidates must agree with the source-version MCP read; amounts never select candidates.

Reuse: existing LangGraph/PostgresSaver and official MCP SDK; keep synthetic workflow compatible. No payment execution or paid model calls. Original public invoices may be analyzed and paused but never automatically signed off. Safety tests use explicitly synthetic isolated postings/snapshots and clean their checkpoints.

Acceptance: actual public-source analysis pauses with persistent checkpoint; isolated browser review finishes graph; committed-review-before-resume crash window recovers after restart; retries/concurrent calls remain safe; UI/export expose execution phase. Document graph/SQL consistency limits and observed evidence.

# Evidence-region inspection slice

Goal: reviewers can open a source crop with an overlay around the actual invoice field or independent payment row. Reuse PDF.js coordinates, Poppler rasterization, Tesseract coordinates and PostgreSQL; add no image-generation or PDF engine dependency.

Scope: selected MFDA invoice references, totals, dates/due date and candidate check rows. Source-specific descriptors derive target strings from persisted records. Exact matching preserves financial punctuation/signs and token boundaries; repeated occurrences stay visible and low-confidence/missing locations require review. Native positions are text-run bounds, not claimed glyph-perfect OCR confidence.

Source handling: verify original packet SHA-256 against the immutable snapshot before indexing. Keep raw originals outside the repository/image. Persist only selected raster crops, coordinates and hashes in PostgreSQL under immutable index runs. Index transaction is atomic; a failed index cannot become the latest successful run. Do not copy remittance/banking fields as structured records. Original source-page links remain available and no crop substitutes for a signed business judgment.

Checks: decimal/sign/prefix counterexamples, repeated occurrences, native and OCR geometry, actual original-PDF crops visually inspected, browser open/close of source regions, original cases remain unsigned. Source indexing is an explicit local operator command, not an unrestricted web upload or URL fetch endpoint.

# Reproducible public-source demo slice

Add an explicit operator command that downloads the two pinned official historical packets, verifies their SHA-256 hashes, caches originals outside Git/container context, builds the local stack and runs import → MCP/LangGraph analysis → evidence-region indexing. Do not fetch arbitrary user URLs, automatically accept changed publisher content, call a paid model or create reviewer decisions. Existing reviews must remain unchanged. The offline flag reuses verified cached originals; Docker builds may still require registry access. A clean-source run and subsequent cache reuse should leave the same original business facts and safe paused state.

# Printable real-source workpaper slice — 2026-12-13

Goal: export a specific immutable real-case snapshot as a standalone English HTML audit workpaper and JSON. Include invoice facts, independent payment candidates, findings, committed reviews, workflow state, source hashes and original page links. Embed verified source-crop PNGs so a downloaded HTML document does not depend on the app remaining online. No reviewer credentials, scripts, editable approval forms, new decisions or paid model calls.

Reuse existing report/review lookup, PNG records and browser printing. Verify embedded PNG hashes before export; missing/corrupt crops must be disclosed rather than fabricated. A prior snapshot export must not silently switch to the latest report. Test pending and reviewed states with isolated safety records, inspect actual public-source HTML/print output, and preserve unsigned originals.
