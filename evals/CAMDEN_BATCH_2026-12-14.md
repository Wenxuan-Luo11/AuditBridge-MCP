# Camden records batch — 2026-12-14

Source: [Camden County official Spaceport records](https://www.co.camden.ga.us/1286/Spaceport-Camden-Records). Owner files 8–11 are saved index pages, not individual invoices. Their links and the live official index were combined, deduplicated by publication document ID and filtered for FVI plus Capital/Capitol Resources spelling variants, including Resoucres.

## Completed local processing

- 146 PDFs downloaded: 77 FVI and 69 Capital/Capitol Resources; approximately 310.7 MiB.
- All 1,304 publication pages inventoried and natively extracted; no native extraction errors.
- All 586 low-text pages processed by offline OCR; zero OCR execution errors. Conservative word-confidence/coverage checks retain 546 review flags. Flags are not equivalent to 546 wrong pages and do not establish numerical accuracy.
- Full CSV/JSON inventory and private original-PDF archives produced outside the application repository. Each PDF was verified against its SHA-256 after archive creation. Raw source documents were not placed in the public-code review bundle.
- Five original invoice/county payer pairs visually checked and processed through the source-eligibility helper and existing decimal-safe money parser. All five selected allocation rows match their original invoice amounts; two gross checks contain multiple invoice allocations. No business sign-off or application database import occurred.

Private deliverables in the continuation workspace outputs: `CAMDEN_BATCH_REVIEW_2026-12-14.html`, document inventory CSV/JSON, reviewed-case JSON, batch summary and two original-source ZIPs. Extraction/OCR scripts, page images and original cache remain under the continuation workspace `work/camden`.

## Reviewed actual-source cases

| Record | Original publisher document | What was verified | Remaining interpretation |
|---|---|---|---|
| Capitol invoice 10015 | 14970; supplier p.2, county p.1 | Invoice $7,345 includes $6,000 consulting plus $1,345 Business Wire; its payer row is $7,345, within a $9,345 check also paying invoice 9951 | Consolidated allocation; receipt is not itself reimbursement authorization; correct fee scope/version needs review |
| Capitol invoice 10301 | 14971; supplier p.2, county p.1 | Finance Department invoice $2,400, within $8,000 check also paying invoice 10365 for $5,600 | Scope-control example: not automatically a Spaceport charge |
| Capitol invoice 10930 | 14965; supplier p.3, county p.1 | $3,500 April 2020 invoice and matching explicit county EFT item | Supplied prior letter does not independently establish 2020 applicability; payer row date and supplier issue date have distinct semantics |
| Capitol invoice 13881 | 14966; supplier p.2, county p.1 | $5,250 for April 1–21, 2022 and matching EFT allocation; signed 2021 $7,500 monthly agreement inspected in document 14746 | 21/30 arithmetic does not establish an agreed proration method or termination effective date |
| FVI invoice 001 dated 2021-01-15 | 15100; supplier p.2, county p.1 | $10,000 invoice and county allocation; composite payer reference preserves the date suffix | Base number 001 is insufficient across repeated periods; payer date fields do not replace supplier issue date |

No county remittance/check copy alone proves bank clearing. Informational VOID/non-negotiable markings do not alone prove payment cancellation. Independent financial exception labels have not been obtained; source inspection and agent-authored expectations are not a population business benchmark.

## Corrected source-gate limitation

The original helper rejected every same-hash invoice/ledger pair, confusing a publication container with authorship. New regression reproduced that false rejection. A same-file pair is now eligible for subsequent checks only with an explicit review of distinct issuers, disjoint positive in-range original pages, the same source container URL and recorded transaction linkage. Existing original-invoice, independent-system, transaction-granularity, provenance and linkage checks remain active. Generated ledgers cannot qualify through this exception.

`npx vitest run test/acceptance-evidence.test.ts`: 6 passed after the repair; typecheck passed. Five actual reviewed bundles then passed the revised metadata gate. Eligibility is not business correctness or approval. No app routes, deployed image, database allocations or review behavior changed; the prior 51/16 runtime evidence is historical evidence for that unchanged runtime, not a fresh whole-tree check of this helper revision.

## Recorded external probe after explicit consent

Five grouped reviewed-fact probes and 12 agent-authored expectations were frozen. Automatic approval review initially rejected the external SiliconFlow transmission because financial evidence payload/destination consent had not been made explicit. The owner then explicitly approved sending these public-record excerpts to SiliconFlow. The same approved payload was executed without a workaround: five calls, 2,049 input tokens, 992 output tokens, estimated $0.00090255. Bank-account, routing and personal-contact fields were excluded.

Strict frozen checks passed 10/12. All 12 answers had exact citations to the supplied reviewed transcriptions. C3 exposed reference ambiguity: the frozen binary reference was no, while the model answered not_determinable and correctly explained that reimbursement entitlement was not established. C4 answered the scope question correctly with payer support but omitted the supplier citation required by the frozen two-sided evidence policy. The original expectations, outputs and 10/12 strict score are retained; no request was retried to improve a result. These are development checks, not independent business accuracy or proof of a real overcharge.

## Operational recovery

The existing Docker engine was started for offline processing. A Windows progress-manifest lock interrupted state recording after downloads continued; all 146 valid PDFs were recovered from cache without a second full download. Entries whose final redirect URL was not retained explicitly record null and the recovery note. The OCR worker resumed from per-page cache with invoice-first ordering and bounded image dimensions; all planned pages completed.

This batch materially improves M3 source coverage: real invoices and independently authored county transaction records are available with explicit references. It does not complete Camden ingestion into the existing one-invoice/one-payment workflow. A later source-specific adapter must preserve consolidated allocations, document scopes, fee applicability and uncertainty rather than force these sources into the current mapping or fabricate counterpart records.


## Superseding application status

A separate read-only Camden adapter is now implemented and imported locally through an immutable source snapshot and scoped MCP read. It does not force the five pairs into the existing one-invoice/one-payment approval workflow. See ../DELIVERY_STATUS.md for current verification. Earlier paragraphs describing no import refer to the prior batch-processing stage. Independent business validation is deferred by the owner and is not passed.
