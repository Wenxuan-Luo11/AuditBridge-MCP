# AuditBridge-MCP

[![AuditBridge CI](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/workflows/ci.yml/badge.svg)](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/workflows/ci.yml)

A locally runnable portfolio application for evidence-backed invoice review. This repository publishes the source; it is not a hosted SaaS. [Current delivery status](DELIVERY_STATUS.md) · [PRD and gaps](PRD.md) · [Issue ledger](ISSUE_LEDGER.md) · [Whole-app design handoff](ASTRA_HANDOFF.md)

Start the local [portfolio overview](http://127.0.0.1:3100/portfolio) for a five-minute route through the original invoices, recorded real charge diagnostic, synthetic review flow and separate measured evaluations. It states the verified behavior and open business-acceptance evidence in one place.

AuditBridge reconciles synthetic supplier invoices against purchase orders, goods receipts, and versioned contract clauses. Reviewers can inspect the supporting documents, record a decision, and export a workpaper.

A separate [original invoice workspace](http://127.0.0.1:3100/real-reconciliation) shows three public supplier invoices compared with independently authored payment postings imported into PostgreSQL and read through the official MCP SDK. The imported snapshot has one unique supplier candidate and two unresolved invoice linkages. Reviewers can run durable analysis, select a payment, acknowledge server-computed findings and record an invoice-level sign-off or request more evidence. LangGraph pauses real analysis with PostgreSQL checkpoints. SQL review transactions enforce authorization and allocation; automatic recovery synchronizes a committed decision if graph resume was interrupted. Original public cases remain unsigned until a reviewer acts. Reproduction and original page links are in [the real-data notes](evals/REAL_DATA.md).

```mermaid
flowchart LR
  Browser[Review workspace] --> API[Fastify API]
  API --> Graph[LangGraph.js]
  Graph --> Client[MCP client]
  Client --> Tools[MCP evidence service]
  Tools --> PG[(PostgreSQL + pgvector)]
  Graph --> Models[DeepSeek + Qwen embeddings]
  Graph --> PG
  API --> PG
```

## Interface

![AuditBridge portfolio and case library](docs/images/portfolio.png)

![Synthetic invoice review workspace](docs/images/synthetic-review.png)

The shared navigation, review workspaces, diagnostics, evaluation and offline workpapers were redesigned together. Screenshots show the local application; financial correctness remains a separate validation question.

## Measured external evaluation

The [charge interpretation diagnostic](http://127.0.0.1:3100/charge-diagnostic) records one actual model run over visually reviewed invoice/quote facts from a public audit exhibit. The model identified conflicting labor hours, cited both source records and requested more evidence without inventing a recoverable amount. Audit-reference labels were frozen separately and excluded from model inputs. This is a one-case reasoning diagnostic, with full provenance and limitations, not full contract/ledger acceptance or a population accuracy rate. Reproduction and label-mapping details are in [the intake notes](evals/MIAMI_AUDIT_INTAKE.md).

The fixed ContractNLI sample uses twelve distinct real NDA documents with original human annotations. The original source and selection hashes are recorded in [evals/contractnli-manifest.json](evals/contractnli-manifest.json). The application exposes the report at [/evaluation](http://127.0.0.1:3100/evaluation).

| Metric | Observed result |
|---|---|
| Label accuracy | 9/12 (75%) |
| Macro-F1 | 0.746 |
| Mean model latency | 1.286 seconds |
| Descriptive P95 latency | 2.394 seconds |
| Estimated total model cost for the twelve cases | $0.004468 |
| Original JEA PDF evidence spans located | Native 11/19; OCR 18/19 exact plus one review candidate |
| Real payment PDF versus SQL | All 7,437 extracted PDF rows match; 1,639 additional SQL rows expose coverage gaps |
| Original MFDA field localization | 15/15 selected fields located in 16 occurrences; source crops visually inspected |

These are separate contract-inference, financial-record and localization measurements. The small public benchmark may overlap with model pretraining. MFDA localization uses known target values on three selected invoices, not a general extraction benchmark. Business linkage accuracy still needs independently reviewed transaction labels.

## Run locally

```sh
docker compose up --build -d
```

Open [the case workspace](http://127.0.0.1:3100). Choose **AB-104**, run **Recorded fixture**, and open the July amendment. The shipment precedes the recorded approval. Use the local demo reviewer key `local-demo-reviewer`, record a reason, then open the HTML workpaper or download JSON.

For the complete public-source example, with Node.js and Docker available:

```sh
npm ci
npm run demo:real
```

This command downloads two pinned official historical PDFs (about 27 MB), verifies their SHA-256 hashes, builds the stack, imports independent payment records, pauses real analysis for review and indexes source-region crops. Open [original invoice reconciliation](http://127.0.0.1:3100/real-reconciliation), choose **Inspect invoice total value** or a payment row, and compare the highlighted original pixels. Repeated values remain visible as separate matches. Original page links and full-resolution crops are available.

No model credentials are needed and the command creates no reviewer decisions or payments. Raw originals are cached in ignored `.cache/real-sources`, excluded from the image and repository. Changed publisher content is rejected. `npm run demo:real -- --offline` reuses verified source files; Docker builds may still need registry access. Original documents are not bundled for redistribution.

AB-105 uses an earlier agreement, AB-106 lacks an approval, AB-107 has a quantity mismatch, and AB-108 uses paraphrased contract language. Cases and credentials are synthetic and intended for a loopback demonstration.

## Architecture and reuse

| Upstream | License | Reused capability |
|---|---|---|
| [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) | MIT | Standard Streamable HTTP client and server, tool schemas and discovery |
| [LangGraph.js](https://github.com/langchain-ai/langgraphjs) | MIT | Workflow graph, interrupt and PostgreSQL checkpoint storage |
| [PDF.js](https://github.com/mozilla/pdf.js) | Apache-2.0 | Extraction and validation of source text with page references |
| [pdf-lib](https://github.com/Hopding/pdf-lib) | MIT | Generation of selectable-text synthetic invoices and contracts |
| [pgvector](https://github.com/pgvector/pgvector) | PostgreSQL License | Vector storage and distance ordering in PostgreSQL |

Dependency versions are locked in package-lock.json. AuditBridge owns the reconciliation rules, evidence links, reviewer transaction, and interface.

See [the 12-group reuse inventory](REUSE.md) for integration points and the clearly labeled rough effort-saving estimate.

## Verification

Real-document evaluation is documented in [evals/REAL_DATA.md](evals/REAL_DATA.md). The first fixed external sample uses twelve real ContractNLI test documents with original human labels and scored 9/12. See [failure analysis](evals/FAILURE_ANALYSIS.md) and real-evaluation-results.json. Synthetic workflow results and real contract-inference results have different scopes.

```sh
npm ci
npm run build
npm test -- test/domain.test.ts
npm run eval
npx playwright install chromium
npx playwright test
```

Rules and fixture runs cover ten synthetic cases. The recorded local evaluation matched 9/10 expected labels with narrow rules and 10/10 with predefined fixture outputs. Fixture classifications measure workflow behavior. The seeded vectors demonstrate the database query path. Model-generated embedding comparison and held-out model quality require separate measurements.

The local unit suite passed 45 checks. Fourteen end-to-end checks cover source-region inspection, standalone workpapers, prior-snapshot export, review/allocation safeguards, durable execution, crash recovery and concurrent retries. Fresh CI exercises empty-source states unless originals have been imported; populated workpaper/crop interactions were verified locally. Safety fixtures do not measure real reconciliation accuracy. See PROGRESS.md for verification scope.

The real workspace provides **Open printable audit workpaper** and **Download standalone HTML**. Export is bound to the selected snapshot, embeds hash-verified source crops, preserves unsigned/reviewed status and contains no approval form or reviewer credential. Downloaded HTML works without network access; browser printing creates an A4 document. See [the portfolio walkthrough](PORTFOLIO_WALKTHROUGH.md) for a scoped demonstration and remaining acceptance gaps.

With the official MFDA source records imported, run `node --import tsx src/verify-real-workflow.ts` to analyze the three originals only as far as their persisted human-review pause. After restarting the app, `node --import tsx src/verify-real-workflow.ts --verify-only` checks that all three remain paused and unsigned. Results are saved in `real-workflow-result.json`.

Three original scanned supplier invoices also exposed a real OCR failure: a printed 18.5% rate was read as 185%. Word-level uncertainty now requests visual review even when page-average confidence is high. The original invoice and separate aggregate-spend sources do not establish same-transaction reconciliation; full business acceptance still requires an independently sourced transaction-level ledger. See `evals/REAL_DATA.md`; detailed run reports are generated locally and excluded from the source bundle.

Live mode uses an OpenAI-compatible chat-completions endpoint. Configure `ENABLE_LIVE_MODEL=true`, `MODEL_ENDPOINT`, `MODEL_NAME`, and `MODEL_API_KEY` in a local ignored .env file. Use a provider budget limit before running live cases.

The configured live integration was tested with SiliconFlow DeepSeek-V4.1-Flash-1017 and Qwen3-Embedding-0.6B. Initialize the demo clause embeddings with `node --import tsx src/index-embeddings.ts` using an ignored api.env file. The live retrieval path uses real 1024-dimensional provider vectors with contract effective-date filtering. The fixture mode retains predefined vectors for credential-free regression checks.

The [Camden source review](http://127.0.0.1:3100/camden) adds five visually reviewed public supplier/payer pairs through a separate immutable PostgreSQL snapshot and scoped MCP read. It distinguishes invoice allocations from gross consolidated checks, retains a county Finance Department scope control, and displays the recorded 10/12 strict development diagnostic. It does not approve payments or establish contractual entitlement. Import requires the separately held reviewed JSON and original PDFs; neither is bundled in the source image. Run `node --import tsx src/import-camden.ts <reviewed-import.json> <original-pdf-directory>` with the configured database. The importer verifies each original hash and page count before writing; identical imports are idempotent.


## Engineering challenges

See the [issue ledger](ISSUE_LEDGER.md) for reproducible examples: OCR uncertainty hidden by page averages, scanned bodies obscured by text overlays, distinct issuer records bundled in one PDF, and SQL/checkpoint recovery. Preventive architecture, observed defects and still-open evidence gaps are recorded separately. Attribution distinguishes owner decisions from agent implementation; no measured reviewer time saving is claimed.


## License and publication scope

No project-code license has been granted. Publishing this portfolio source does not grant an open-source license. Dependencies retain their own licenses, listed in the reuse inventory. Public benchmark metadata retains its attribution; original financial PDFs, local database content and provider credentials are not distributed. The recorded charge example contains limited, attributed reviewed transcriptions; it is not a distribution of the original audit exhibit.

## Verification

The redesigned local runtime passed 58 unit tests, 20 Playwright tests and production build/typecheck. Source integrity, unsigned public originals and preserved review safeguards were checked separately. Cloud CI independently passed the same 58 unit tests, 20 browser tests, build, container startup, image OCR check and fixture evaluation: [verified run](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/runs/49419038823) on code commit `61f8f0e`. The cloud installation starts without imported originals; populated original-source paths were verified locally. Independent business validation remains deferred. OpenAPI generation, a dedicated lint gate and production identity/tenant isolation remain unimplemented.
