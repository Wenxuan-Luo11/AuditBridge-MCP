# Miami-Dade audit exhibit intake — 2026-12-13

## Decision and next experiment

Retain this candidate for source-based semantic diagnostics. Do not mark full M3 contract-charge or independent-ledger acceptance complete. The prior MFDA search result remains scoped to those suppliers; it is not a reason to stop the project.

**Executed continuation:** `charge-input.json` now freezes source-only reviewed transcriptions; `charge-reference.json` separately freezes the agent's categorical mapping of the published independent audit finding. The prompt receives no audit finding, publisher identity or annotation text. One live model call passed all six frozen checks, including requesting evidence and declining to invent an exact disallowed amount. Usage: 303 input and 191 output tokens; uncached list-rate estimate $0.00016005, within the $0.01 run allocation. No population accuracy is reported. The diagnostic is visible at `/charge-diagnostic`; provenance fingerprints are verified before display. Source PDFs, OCR quality, applicable terms and independent ledger coverage remain separate acceptance gates.

The completed experiment interprets a quote/invoice conflict using reviewed, explicitly transcribed source facts, with OIG findings held separately for scoring. It measures reasoning over reviewed facts, not end-to-end PDF understanding. The invoice/quote identifiers and evidence-page mapping are documented in the frozen reference. Do not send the whole report to the model. A full contract-compliance claim additionally requires the applicable original terms/amendments and an independent transaction ledger.

## Acquired evidence

[Official report IG18-0006-A](https://www.miamidadeig.org/resources-oig/pdf/2021-reports/2021-08-18-final-audit-report-dtpw-ig-18-0006-a.pdf), issued August 18, 2021, SHA-256 `4c94041c7ce05c29f99ba27e8cbe18f9c624cc52df3fed5a743f12209f41dc9d`.

| Role | Original PDF pages | Intake result |
|---|---|---|
| Invoice exhibit | 38–44 | Invoice 6720136 RI, work order 04041115; pages 38 and 40 visually inspected |
| Quote exhibit | 49 | Same work order, 4041115 without leading zero; visually inspected |
| Independent audit finding | 25–28 | OIG identifies conflicting support and questioned charges; treat as audit evidence rather than a final legal ruling |
| Audit sample schedule | 36 | Candidate cross-reference, not an original independent ledger export |

Published copies contain audit overlays. The quote is rotated and its selectable text consists of annotations rather than the underlying scanned table. Original contract pricing applicability and independent ledger export remain unverified. A separately located county award sheet lists vendors but does not supply the missing applicable fee condition, so it was not adopted as a substitute.

## Reproduced ingestion defect and repair

The shared extractor originally returned page 49 as native text, 160 characters, `reviewRequired=false`. Image inspection showed the actual table was missing. The root cause was a completeness heuristic based only on extracted text length and character patterns.

The extractor now checks painted raster size using the PDF transformation matrix. An individual raster occupying at least half the page triggers review and automatic OCR in auto mode. Successful OCR retains the raster/annotation warning. A small logo remains native. This is a conservative heuristic, not a proof of complete text coverage: tiled scans, clipped images, vector outlines and confidently wrong OCR remain limitations.

Verification: regression failed before repair and passed afterward; 5 document tests and 7 evidence/region tests passed; typecheck passed. On the actual quote, offline auto mode produced 1,985 characters with the table body present, `method=ocr`, and `reviewRequired=true`. This does not resolve annotation leakage or establish financial correctness.

Original packet, selected extraction results, rendered pages and the small reproduction script remain outside Git in `../../work/real-payments/`. The intake/ingestion batch used no provider calls; its subsequent reasoning experiment used the single call recorded above. No original-case sign-off, new transaction import or payment action occurred. See `miami-audit-intake.json` for machine-readable intake status.

## Reproduce without overwriting the recorded result

From the app directory, validate the original packet and freeze the same input/reference/prompt in a separate directory without calling a provider:

```sh
node --import tsx src/eval-charge.ts ../../work/real-payments/miami-dade-ig18-0006-a.pdf --output-dir=../../work/real-payments/charge-reproduction
```

Add `--live` only for an explicitly intended new request within the remaining authorized budget. It uses ignored `api.env`, a model/host allowlist, a $0.01 request allocation and no retries. An existing result in that output directory is protected from overwrite. The historical displayed result stays unchanged; a fresh stochastic prediction may differ. The reserved $0.05 prior-spend allowance is conservative session bookkeeping, not a provider billing statement. Published uncached prices were checked on the date recorded in the manifest.
