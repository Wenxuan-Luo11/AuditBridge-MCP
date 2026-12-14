# Contract-charge source acceptance — 2026-12-13

Decision: **not eligible for real financial semantic accuracy evaluation**. The existing three-invoice MFDA slice remains useful for deterministic invoice/payment comparison and durable review. No paid inference was run; no contract-compliance gold labels were created.

Continuation: this decision applies to the MFDA slice and existing corpora, not all possible public sources. A subsequent audit-first search acquired a stronger candidate with original invoice/quote exhibits and independent findings, and exposed a repaired PDF ingestion defect. See [Miami-Dade intake](MIAMI_AUDIT_INTAKE.md). Continue with source/input qualification rather than treating this report as a project stopping condition.

## Evidence reviewed

| Source | Provenance and location | What it establishes | Missing evidence |
|---|---|---|---|
| [January board packet](https://fmdiversion.gov/wp-content/uploads/2025/01/January-Board-Packet.pdf) | SHA-256 `3d528a81a2d556778c7566a23c121b919e8adde14b439176c2f49c622d216cb2`; PDF pages 45–46, 49–50, 51–52 | Original Dorsey invoices 4034799/4042459 and Ankura CI-130582; supplier-stated charges and timekeeper summaries | Independently agreed applicable fee schedule, engagement terms, amendments and approval conditions |
| [February board packet](https://fmdiversion.gov/wp-content/uploads/2025/02/Final-February-Board-Packet.pdf) | SHA-256 `ab87231a6d75bf2e48e5df3bd98ed728c5c4adb90f7ef2dd5fabc5067e868d05`; PDF page 11 | Separately authored January payment postings | Shared invoice references and an independent finding on whether each charge satisfies contract conditions |
| [December rate-increase approval table](https://fmdiversion.gov/wp-content/uploads/2024/12/December-2024-MFDA-Board-Packet.pdf#page=149) | SHA-256 `d761b86ccebbfca4d14d96e68d7c9f0c07443b55e297659f82405eded3641f7f`; PDF page 149 of 149; original page rendered and visually inspected | Authority-authored context about supplier rate increases | Executed fee terms, base rates, invoice/matter applicability and independent adjudication |

Both existing packet hashes were recomputed and matched the pinned source manifest. December is a separately acquired contextual source, not a new invoice/payment dataset. Originals, extracted page text and the page-149 render are retained outside Git in `../../work/real-payments/`. December is deliberately excluded from `public-sources.json`, whose two entries drive the existing import demo.

## Findings and interpretation limits

The December table classifies both suppliers as “No Contract”. Ankura's note nevertheless says its contract started in 2024. The table therefore cannot establish that no agreement exists. Its scope description is also insufficient to prove applicability to Ankura project P-013258. Dorsey's row records a 6.80% approved increase for 2024, but supplies neither an agreed base-rate schedule nor a transaction-level finding. It cannot establish an overcharge or compliant charge on either selected invoice.

Dorsey's invoice pages refer to a separately supplied service-charge rate schedule. The invoice's conditional payment wording allows other express agreements; counting 30 days alone cannot establish a contractual breach. Ankura's invoice and attached summary also show different invoice dates (December 12 and December 11). Preserve both source observations; do not silently resolve them into a contractual date. Timekeeper rates printed by the billing supplier are observations, not independent gold labels.

## Coverage of other existing sources

| Corpus | Source qualification outcome |
|---|---|
| ContractNLI | Independent NDA labels exist, but no linked financial transaction or fee-condition labels. Preserve its separate 9/12 result. |
| Cambridge payment PDF/CSV | Cross-format payment consistency; no original invoice plus applicable fee agreement. |
| SBC CleanEarth invoices and aggregate spend | Original invoices exist; redacted identifiers and different periods prevent same-transaction linkage. Aggregate spend is not an independent charge label. |

## Bounded supplement and stopping decision

Two targeted publisher-domain searches were performed after the initial supplier/rates query: Dorsey engagement terms for 2024 and Ankura agreement/rates for 2024. The relevant December approval table was downloaded, hashed, extracted and visually reviewed. Other surfaced packets/payment totals did not establish the missing applicable agreement or adjudication. This was a bounded source search, not an exhaustive finding that the documents do not exist. Stop here rather than expand into unrelated suppliers or generate counterpart data.

Eligible financial semantic cases in this reviewed slice: **0**. Contract-charge accuracy: **not measured**. The source-qualification outcome is an evidence gap, not an independently annotated model outcome. No new case was imported, analyzed, reviewed or signed off by this slice.

To reopen acceptance, obtain an original effective agreement/rate schedule and relevant amendments tied to a selected invoice's supplier, matter and service period; independently supported transaction linkage; and an authority/auditor finding or separately reviewed annotation with explicit evidence and unresolved conditions. Freeze those labels before inference and keep them out of model inputs. Payment approval alone is insufficient. Then run the smallest qualified sample within the remaining authorized provider budget.

Verification was limited to source hashes, existing extracted invoice pages and the newly rendered contextual table. No application code changed, no full suite was rerun, and prior runtime verification remains version-scoped in `../VERIFICATION.md`.
