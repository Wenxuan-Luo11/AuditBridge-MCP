# Local portfolio acceptance

Entry: `http://127.0.0.1:3100/portfolio`. This document separates the reviewable local portfolio from the still-open real business acceptance criterion. The final image and exact check counts are recorded in `VERIFICATION.md`.

| Reviewer journey | Observable result | Evidence |
|---|---|---|
| Find the demonstrations | One overview distinguishes original invoices, recorded real reasoning, synthetic workflow and evaluations; each returns to the overview | `e2e/portfolio.spec.ts`; desktop/mobile visual inspection |
| Inspect original invoice and payment candidates | Source references, crops, findings and explicit unresolved linkage remain visible | Real reconciliation/evidence browser tests; original snapshot and region checks |
| Inspect a real charge judgment | Frozen source facts are separate from audit-reference labels; model cites the conflict and requests evidence without asserting an exact disallowed amount | `charge-diagnostic-manifest.json`, `charge-diagnostic-result.json`, unit and browser diagnostic checks |
| Review and recover | Per-finding acknowledgements, authorization, source allocation and committed-decision recovery are enforced | Isolated review/workflow tests, including browser restart recovery |
| Export a historical record | Standalone HTML/JSON preserves the selected snapshot, source evidence and committed review history | Historical export tests; previously inspected four-page original-source workpaper |
| Start without imported originals | Missing-source state explains the gap and links to the recorded diagnostic, overview and synthetic cases | Empty-state unit check; source-aware browser branch |
| Encounter mismatched diagnostic artifacts | Display fails with a recovery message; changed facts/labels cannot inherit a prior success | Diagnostic provenance-drift unit checks |

## Accepted local scope

The portfolio explains and demonstrates typed evidence integration, persistent controlled review, version-bound exports and task-specific model behavior. It uses existing source-specific adapters; no unrestricted upload or general financial audit product is claimed. Recorded model output remains labeled and is never executed as a business decision. Routine page viewing and all automated tests require no paid inference.

## Open M3 business evidence

The original acceptance standard remains an original invoice plus an independently sourced same-transaction ledger, with reviewed linkage and applicable fee terms/authorizations for semantic charge conclusions. MFDA's missing invoice references and the Miami-Dade diagnostic's absent executed terms/ledger prevent a full business-acceptance claim. The audit-reference mapping is derived from a published independent conclusion, with no new independent human annotator claimed. No population financial accuracy has been measured.

This evidence gap is documented, not waived. Additional generalized source hunting or generated counterpart data would not close it. Reopen this gate when a qualifying source pair and applicable terms are available; use the existing import, review and diagnostic foundations rather than a replacement scaffold.

## Reproduce and preserve

- Start the existing stack and use `npm run demo:real` for pinned MFDA originals; the verified cache supports `--offline`. Read `README.md` for prerequisites.
- Recorded charge results are included locally; freezing a fresh reproduction uses no provider call by default. See `evals/MIAMI_AUDIT_INTAKE.md`.
- Preserve the current database volume and original unsigned cases. Safety tests use isolated records. No original case was automatically approved.
- Original work and source caches were preserved. The reviewed source allowlist is now committed and published; current state is recorded in DELIVERY_STATUS.md.
- [Actual cloud CI](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/runs/49419038823) and unauthenticated source-repository access were verified after the owner authorized publication. A public app deployment remains separate and has not been performed.


## Current Camden extension and owner deferral — 2026-12-14

The read-only Camden source adapter is implemented and imported locally: five visually reviewed original invoice/county allocation pairs, source hashes and page links, separate gross checks, date meanings and scope control. The original 10/12 strict diagnostic remains visible. Browser → official MCP SDK → get_camden_snapshot → PostgreSQL was verified. Reimport is idempotent and existing invoice reviews remain zero. Clean installations show an explicit no-import state; private source data is not bundled.

Independent human business validation is deferred by the owner. It remains unverified, not failed or passed. Current packaging and version evidence live in DELIVERY_STATUS.md. UI redesign must cover all application pages and preserve these boundaries.
