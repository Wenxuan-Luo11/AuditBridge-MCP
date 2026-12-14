# Portfolio walkthrough and acceptance notes

This project demonstrates an evidence integration and controlled-review architecture. The original financial example is a public-source reference case, not a deployed finance product or an independently certified audit.

## Five-minute walkthrough

1. Open Portfolio, then Original invoices. Jump to CI-130582. Compare both invoice-total occurrences with the payment row. Select a payment to inspect updated findings. Leave the original unsigned.
2. Open the printable workpaper. Check the snapshot ID, source hashes and embedded crops. The captured original prints on seven A4 pages. The reviewed synthetic example prints on one.
3. In Camden compare invoice 10015’s $7,345 allocation against its $9,345 gross check. Inspect the Finance Department control and expand the frozen diagnostic. The recorded result remains 10/12.
4. Open Charge diagnostic to compare the billed and quoted labor. Evaluation separately reports classification, localization and payment coverage.
5. In Synthetic cases run AB-104 in recorded mode. Inspect the contract, acknowledge findings, enter the reviewer reason and save. Refresh and open the historical workpaper.

## What the evidence establishes

- Original supplier PDFs and a separately authored actual payment report were processed through PostgreSQL and an authenticated standard MCP tool.
- Real analysis pauses in LangGraph with PostgreSQL checkpoints. An SQL review is the authority for resume; a pending-sync worker closes the commit/resume crash window.
- Exact financial matching preserves decimal points and signs. Known-target localization found fifteen selected fields in sixteen occurrences. This is a small, source-specific localization check.
- Deterministic business rules and technical safety tests are separate from model evaluation. The twelve-document ContractNLI sample with original human labels scored 9/12. Public benchmark training overlap is unknown.

## What remains unproven

The additional `/charge-diagnostic` journey demonstrates one live financial reasoning case: open it from the real invoice workspace, compare the cited invoice/quote labor facts, inspect the separately frozen audit-reference checks and return to invoice review. The model requested evidence and left the exact disallowed amount unknown. Inputs are visually reviewed transcriptions, not the annotated PDF or audit conclusions. Source/input/prompt/reference hashes and provider usage are recorded. No decision or payment can be made from this diagnostic. This adds a real financial example without establishing full contract/ledger acceptance.

- General invoice ingestion across arbitrary templates, languages and scans is unsupported. MFDA adapters intentionally select known source layouts and invoice IDs.
- The public payment ledger lacks shared invoice references. No independent transaction-label accuracy is claimed and original cases remain unsigned until a real reviewer acts.
- The MFDA financial example does not need an LLM for its exact-field arithmetic. Model-assisted interpretation is demonstrated in the synthetic surcharge journey, separately evaluated on real NDA text, and tested in one real invoice/quote diagnostic over reviewed transcriptions. A fully joined real contract/invoice/transaction semantic evaluation remains future work.
- One invoice maps to one payment. Partial/combined payments and reopening final reviews are not implemented. Shared local demo credentials are not multi-tenant identity management.
- Local checks and a CI definition are available; successful public CI and public deployment have not been claimed.

## Product review focus

Before expanding scope, examine whether a reviewer can trace an observation to its original source, understand missing linkage, retain a decision after restart and export an honest unsigned or reviewed workpaper. Do not equate passed infrastructure tests or field-location coverage with financial correctness. Broader independent labels and real semantic cases take precedence over adding more frameworks.


## Camden branch and current presentation

From `/portfolio`, open `/camden`. Show invoice 10015: $7,345 allocated versus $9,345 gross check; then show invoice 10301's Finance Department scope. Invoice 13881's $5,250 partial-month arithmetic does not establish contractual proration authority. Expand recorded model checks: keep the original 10/12 result and both failures. Open original pages and download the immutable JSON. This branch is read-only; routine viewing makes no model call. Fresh source-only installs show an honest no-import state.

The full walkthrough covers the portfolio, synthetic case list/analysis/review, original-invoice workspace and source panels, Camden, charge diagnostic, evaluation and historical printable workpaper. ASTRA_HANDOFF.md defines redesign acceptance for all of them. Historical videos/screenshots are not proof of the redesigned interface.
