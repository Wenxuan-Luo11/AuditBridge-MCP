# Current delivery status

Updated 2026-12-15. This is the current-state entry; PROGRESS.md and VERIFICATION.md retain dated history. See PRD.md for requirements and ASTRA_HANDOFF.md for the next authorized design slice.

## Current redesign acceptance

Runtime image `sha256:83fc785f51d7f337ac2c19f1ed6c412bddf6230dffebf984332af2c9639ae850`. Production build and typecheck passed. All 58 unit tests and 20 Playwright tests passed. A first unit run timed out during the image build. The unchanged unit command then passed. The first browser collection failed loading Fastify in the runner. Running the injection fixture in a child process resolved collection.

Full desktop/mobile captures and reviewed A4 print samples accompany the private redesign handoff.

## Product boundary

AuditBridge is an English, locally runnable portfolio application showing evidence integration, controlled review and task-specific evaluations. It has a real Fastify backend, a separate authenticated official MCP service and PostgreSQL/pgvector persistence. It is not a publicly deployed or production-ready multi-tenant SaaS.

| Area | Current outcome | Limit |
|---|---|---|
| Synthetic workspace `/` | Analyze, inspect contract versions, acknowledge findings, review and export | Seeded demo behavior is not financial accuracy |
| Original invoices `/real-reconciliation` | Three MFDA originals, independent payment candidates, durable LangGraph review and source crops | Missing ledger invoice references require judgment; no public original is signed off |
| Camden `/camden` | Five original invoice/payer pairs via immutable SQL and scoped MCP; distinct allocations, gross checks and scope | Read-only; reviewed transcriptions; no contractual approval or bank clearing |
| Charge diagnostic `/charge-diagnostic` | Recorded real invoice/quote probe, isolated audit-reference labels, 6/6 checks | One selected example, not general reconciliation accuracy |
| Evaluation `/evaluation` | ContractNLI 9/12, extraction/localization and coverage reported separately | Small samples; pretraining overlap unknown |
| Portfolio `/portfolio` | Unified entry and navigation across the demonstrations | Redesigned and locally verified |

## Historical pre-redesign version and verification

Runtime image: `sha256:1cf73a0653a691299a82325ade219e017a776ce2a0f4e103f082c74384362255`.
Camden snapshot: `camden-b1f1b8a1b4a199211f162672`; content hash `b1f1b8a1b4a199211f162672359f42c1a158f07ededbfbc2c6fc6fd7c75ebce8`.

The runtime version passed production build/typecheck, 11 targeted units and 2 targeted browser journeys, with desktop/mobile inspection. Reimport yielded one snapshot with the same hash. Existing original invoice reviews remained zero. The prior 51-unit/16-browser full-suite result is historical for an earlier runtime. Prepublication source checks passed: production build/typecheck, 58 unit tests across 16 files and 2 targeted browser journeys, including portable screenshot output. Shared entrypoints contain no machine-specific absolute paths; local documentation-link checks found no broken links. The version-scoped record is release-evidence.json. Private archive identity is in the delivered bundle report; neither implies cloud CI.

That earlier cleanup changed documentation, ignores, test paths and packaging. It predates the redesigned runtime recorded above.

## Requirements intentionally not claimed

OpenAPI generation and a dedicated lint gate are unimplemented proposals. Shared local reviewer/service keys are not per-user RBAC, SSO or tenant isolation. General uploads, combined/partial-payment approval and final-review reopening are outside the verified MVP. No production security/compliance certification, live ERP integration, independent reviewer time savings or financial accuracy rate is claimed.

Independent human business validation is deferred at the owner's request. Applicable contract/fee authorization and independent exception labels remain evidence gaps; the owner is not asked to find someone before design work continues.

## Publication

Whole-app redesign completed locally.

The owner authorized GitHub source publication on 2026-12-15 after acceptance. The public repository is [https://github.com/Wenxuan-Luo11/AuditBridge-MCP](https://github.com/Wenxuan-Luo11/AuditBridge-MCP); unauthenticated repository/README access was verified. [Cloud CI](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/runs/49419038823) passed on code commit `61f8f0ee4c5766d9ac3801b8a8598c10941aadd5`: 58 units, 20 browser tests, production build, fresh container startup, OCR and fixture evaluation. Original-source populated paths were verified locally; cloud CI uses clean no-import branches. Later documentation-only records do not change the tested application code. Public app hosting remains outside scope. No project-code license has been granted.

## Preserve

Keep database volumes, original unsigned cases and public-source caches. Do not approve original financial records for a demo. Tests create isolated synthetic records. Do not rerun paid model calls, the 146-PDF download or 586-page OCR merely for styling or cleanup. Credentials and original-source archives stay outside the source bundle.
