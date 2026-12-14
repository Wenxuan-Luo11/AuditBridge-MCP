# Real-document evaluation

Distribution note: root-level `*-result.json` / `*-results.json` files named below are historical or locally generated run artifacts, not bundled application inputs. Portable benchmark attribution and selection hashes are in [contractnli-manifest.json](contractnli-manifest.json); the displayed metric summary is real-summary.json. Raw originals and private caches are excluded.

AuditBridge evaluates external documents with independently supplied labels in addition to synthetic workflow regressions.

Contract-charge source qualification (2026-12-13): existing sources plus a bounded MFDA supplement yielded **0 eligible financial semantic cases**. Accuracy remains unmeasured. See [source acceptance](CONTRACT_CHARGE_SOURCE_ACCEPTANCE.md) for verified provenance, evidence gaps and reopening criteria. This does not change the separate historical results below.

The subsequent [Miami-Dade audit intake](MIAMI_AUDIT_INTAKE.md) contains a stronger candidate and a verified ingestion repair. It remains separate from measured results until source facts and independent audit labels are isolated and frozen.

That isolation has now been completed for one reviewed-fact diagnostic. `charge-input.json` and `charge-reference.json` hold separate facts/reference mappings; `charge-diagnostic-manifest.json` freezes their hashes and the prompt before inference. `charge-diagnostic-result.json` records one live request (303 input / 191 output tokens; estimated $0.00016005), with all six diagnostic checks passed. The reference is an agent-authored categorical projection of a published independent audit finding. This is not a new independent human annotation or an end-to-end PDF/contract/SQL evaluation. Inspect it at `/charge-diagnostic`.

## ContractNLI

Source: https://stanfordnlp.github.io/contract-nli/

Koreeda and Manning (2021), ContractNLI: A Dataset for Document-level Natural Language Inference for Contracts, Findings of EMNLP. Dataset license is CC BY 4.0. Preserve attribution when redistributing data or derived samples.

Download the original dataset archive from the source page. Use its test.json with:

```sh
node --import tsx src/eval-real.ts /path/to/contract-nli/test.json
```

The runner reads provider credentials from ignored api.env, freezes a manifest before requests, and evaluates twelve full documents with a maximum of 24,000 characters each. It samples one hypothesis per document in ascending ID order, four per original class. Gold labels and gold evidence spans are used only for scoring and sample balancing. They are excluded from model inputs. The prompt was fixed before this run.

The result preserves URLs, SHA-256 hashes, classifications, span indices, latency, usage, and failures. A $0.10 run allocation sits within the authorized $2.50 session budget. Published uncached prices are used as an estimate.

The initial external evaluation scored 9/12 for label accuracy. This small, balanced NDA sample evaluates contract inference and span localization. The source is publicly available, so model-training overlap is unknown. This result cannot establish full invoice/SQL reconciliation quality.

## Further real app evaluation

The original six-page JEA PDF from ContractNLI was also passed through the shared PDF.js extraction function. Only 11 of 19 original human evidence spans could be matched on a single page after alphanumeric normalization. Missing spans were not recovered by concatenating page text. Inspection found corrupted character mappings in portions of the extracted text. The report retains the original PDF hash and source URL in real-pdf-extraction-result.json.

ContractNLI text-based inference and original-PDF extraction have separate results. Accurate source-text inference cannot establish reliable PDF ingestion. Real upload acceptance must include corrupted-font detection or an OCR fallback and evidence localization checks. Until verified, the supported ingestion scope remains the tested selectable-text documents.

The embedding integration now uses Qwen/Qwen3-Embedding-0.6B for live queries. An initial three-clause synthetic index was written into PostgreSQL and verified through MCP. Public real-document retrieval still requires a source corpus, original relevance annotations, and separately reported retrieval metrics.

The next app evaluation should use original public invoices or contracts with independently checked transaction records and exception labels. Preserve original documents, human annotations, dataset versions, and permission to redistribute. Track evidence extraction errors separately from retrieval, applicability, arithmetic, and review-state errors. Generated counterpart records must be labeled synthetic, even when the source invoice is real. Synthetic app scenarios stay useful for restart, permissions, and deterministic counterfactual checks.

## Real PDF and SQL payment consistency

The official Cambridge City Council 2025/26 payment report and corresponding original CSV were downloaded from https://www.cambridge.gov.uk/invoice-payments-over-500 for attributed internal verification. The original source files are outside the repository. Publisher terms need checking before any redistribution.

The CSV's 9,076 rows were loaded into PostgreSQL with the original file hash and source-row identity. Independent PDF extraction read 122 pages and identified 7,437 rows. All 7,437 matched the CSV-derived SQL records after documented currency, optional-account and dash-encoding normalization. The additional 1,639 SQL rows correspond to absent period 9 (671 rows) and incomplete period 12 coverage (968 additional rows) in the PDF.

This is a real cross-format financial-record consistency check. It uses official payment reports, not original supplier invoices, purchase orders or goods receipts. The original invoices and independent transaction records still need to be sourced for full invoice reconciliation acceptance.

Reproduce with:

```sh
node --import tsx src/verify-real-payments.ts /path/to/original.csv /path/to/original.pdf
```

## Original scanned supplier invoices: SBC procurement attachments

Source: https://epro.sbcounty.gov/bso/external/bidDetail.sda?docId=FPD126-OFM-6161 . Attachment 360136 contains three redacted original CleanEarth invoices; 360139 contains 2024 aggregate spend. Keep originals outside the repository pending redistribution-rights review. The invoice dates are 2025/2026, identifiers are obscured, and monthly totals cannot establish same-transaction linkage. This is an OCR regression source, **not** a passed business reconciliation evaluation.

Visual inspection of invoice page 2 found a printed 18.5% rate that OCR read as 185% with word confidence 42.804054. Page-average confidence had incorrectly omitted the review warning. Extraction now also flags any word below confidence 60. This conservative heuristic may flag logos or other harmless words and still cannot catch confidently incorrect OCR. It never silently repairs numbers.

Reproduce in the OCR-enabled container with `node --import tsx src/verify-real-invoices.ts /path/to/original-invoices.pdf /path/to/original-spend.pdf`. The aggregate result excludes invoice text and publishes source hashes, review flags and the reasons that the source pair is ineligible for full business acceptance.

The owner confirmed that full acceptance requires an original invoice plus an independently sourced transaction-level ledger, with reviewed same-transaction linkage. `checkAcceptanceEvidence` rejects payment-report substitutes, generated/transcribed counterpart rows, aggregate spend and missing provenance. This metadata check supports source review; eligibility is not proof of authenticity or successful business reconciliation.

## MFDA original invoices and separately authored actual payment postings

Original invoice packet: https://fmdiversion.gov/wp-content/uploads/2025/01/January-Board-Packet.pdf . Selected supplier invoice pages: 45 (Dorsey 4034799), 49 (Dorsey 4042459), and 51 (Ankura CI-130582). Independent expense report: https://fmdiversion.gov/wp-content/uploads/2025/02/Final-February-Board-Packet.pdf , page 11, Report 59, EXP-2025-01. The report is authored by the authority and includes actual check dates/numbers, not an invoice transcription. Original packets remain in work/real-payments outside the repository. Source hashes are retained in the result. No banking/remittance information is copied into app records or exports.

The runner extracts the original PDFs independently, imports all three postings for the selected suppliers in the published January period into PostgreSQL, reads them back, compares the original invoice fields, and saves an immutable report snapshot. The application reads that SQL snapshot at `/real-reconciliation` and `/api/real-reconciliation`, with page links and a downloadable workpaper.

Reproduce from the app repository with:

```sh
node --import tsx src/verify-real-reconciliation.ts /path/to/mfda-january-2025.pdf /path/to/mfda-february-2025.pdf
```

This source-specific adapter selects three known invoices. It does not measure general invoice-extraction accuracy. No generated counterpart records or paid model calls are used. Matching does not filter candidates by amount. Ankura has one supplier candidate, check 341947, USD 76,044.50, matching the invoice amount. Its printed due date is January 11, 2025 and the check date is January 23, 2025; this is a date observation, not proof of a contractual violation. Both Dorsey invoices retain two supplier candidates each and unresolved linkage.

The ledger omits invoice references. Even the unique Ankura supplier candidate needs a reviewer to confirm same-transaction linkage. Original public cases remain unsigned. The original-invoice workspace supports explicitly selected payments, server-recomputed findings, per-finding acknowledgement and durable SQL reviews. Real-source analysis also uses LangGraph/PostgresSaver and pauses before a committed human decision. SQL/graph synchronization recovers automatically after interruption. Independent-source acquisition, PDF-to-SQL comparison and review controls are verified; complete reviewed business acceptance remains open until actual reviewer action. Isolated synthetic safety tests verify concurrency and state handling, not real business accuracy. See `real-invoice-reconciliation-result.json` and `MFDA_SLICE.md`.

## Source-region inspection and reproducible demo

`prepare-real-evidence.ts` passes original packets to the local OCR-enabled container. The indexer verifies both SHA-256 hashes against the immutable snapshot before locating fields. PDF.js supplies native text-run bounds; Tesseract supplies OCR word bounds when needed. Poppler renders cropbox-aligned PNG strips at 300 DPI. Only selected crops and their metadata are stored in PostgreSQL under immutable index runs. Raw originals are excluded from Git and the image. Financial matching preserves decimal points, signs and token boundaries; repeated occurrences are retained for review. Native positions carry null OCR confidence, not an invented certainty score.

The selected MFDA sample located 15/15 requested fields in 16 occurrences. The Ankura amount appears as both net amount and invoice total; both remain visible. Visual inspection covered all unique crop positions: both Dorsey invoice templates, Ankura reference/date/due date and both amount occurrences, and all three original payment rows. These are known-target localization checks on three invoices, not a held-out extraction or business-linkage accuracy result.

The English workspace opens/closes source panels, restores keyboard focus, shows uncertainty, links original pages and supports full-resolution crop inspection. Payment-row overlays mark check, date and amount. Image hashes are checked by the populated browser test. A deliberately wrong source hash was rejected without replacing the existing index. Missing/unavailable regions explicitly direct the reviewer to the original page.

From the app repository, `npm run demo:real` downloads the two pinned official historical PDFs, builds the stack, imports independent payments, runs analysis to the durable review pause and indexes source regions. The source manifest is `evals/public-sources.json`; originals stay in ignored `.cache/real-sources`. `--offline` reuses verified originals, although Docker builds may still access registries. A cold download/import run and a subsequent cache-based run both passed locally. The first 90-second download attempt timed out; the operator command now provides transfer progress and a bounded five-minute limit. It does not silently accept changed content, call a paid model or create reviewer decisions. See `real-demo-result.json` and `evidence-index-result.json`.
