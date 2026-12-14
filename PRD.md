# AuditBridge product requirements

Version 0.5 · current scope recorded 2026-12-15 · English portfolio application

This is the canonical requirements document. [Current delivery status](DELIVERY_STATUS.md) distinguishes implementation, verification and intentionally deferred work. Historical progress entries are dated evidence, not current release assertions.

M0–M2 foundations and the bounded local M4 portfolio are implemented. M3 technical safeguards and selected-source diagnostics are implemented; independent financial/business acceptance is deferred at the owner's request, not passed. The Camden read-only adapter is now imported and verified through browser → scoped MCP → immutable PostgreSQL snapshot. It preserves five reviewed invoice/payer pairs, consolidated allocation rows, a scope control and the original 10/12 strict development result. It cannot approve Camden invoices. Viewing recorded diagnostics makes no provider request.

The runtime is TypeScript/SQL, Fastify/Zod, React/Vite, official MCP SDK, LangGraph/PostgreSQL checkpoints, PostgreSQL 17/pgvector, PDF.js/Poppler/Tesseract, Docker Compose, Vitest and Playwright. Earlier Python/FastAPI suggestions were replaced by the agreed TypeScript implementation.

## Explicit requirement gaps

- OpenAPI generation and a separate lint gate were proposed but are not implemented. They are deferred technical enhancements, not passing checks.
- Viewer/reviewer separation currently uses local shared reviewer credentials and service authorization. Server-derived per-user identity, case-level access and tenant isolation are not implemented.
- Broad, independently labeled retrieval and real invoice/contract entitlement quality are not established. Source-specific field matching and selected diagnostics must retain their narrower labels.
- General uploads, combined/partial-payment approval and final-review reopening are outside the verified MVP. Camden offers read-only allocation comparison only.
- GitHub source publication and [actual cloud CI](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/runs/49419038823) are verified. No hosted SaaS, independent human onboarding study or business-quality acceptance is claimed. Release metadata records the precise published version.
- A historical demo video exists locally; it does not represent every current page. Refresh after visual redesign.

The detailed baseline below retains acceptance targets, including stronger production goals that remain unfulfilled. Read these with the gap list above; proposed controls must not be presented as implemented.

## Purpose and audience

Help an accounts-payable reviewer reconcile a supplier invoice against purchase orders, goods receipts, and versioned contract clauses. Give portfolio reviewers a reproducible demonstration of document understanding, typed enterprise integration, persistent human review, and measurable model behavior.

The central question is whether a charge is supported by the available transaction records and applicable contract evidence. Success means a reviewer can trace a finding, resolve it with a reason, and export the evidence and decision.

## Demonstration scenario

An invoice includes a €180 expedited-shipping fee. The PO and receipt match. A contract amendment effective July 1 requires purchasing-manager approval before shipment. Shipment occurred July 10; approval was recorded July 11. The application flags a potential contract exception with the invoice line, applicable clause, shipment record, and approval timestamp. Changing the transaction date or removing evidence produces an appropriate different result.

## MVP scope

- Seeded, clearly labeled synthetic cases containing invoice PDFs, contracts, amendments, purchase orders, goods receipts, and approval records.
- A case list showing status and findings, a case detail view, linked evidence, a persistent review queue, and evidence-pack export.
- Born-digital English PDFs with selectable text and stable page references. The initial workflow opens a seeded case. General document ingestion and scanned-document OCR follow later.
- Real-file ingestion validation includes original PDF extraction and page-local evidence matching. Corrupted character mappings or missing source evidence require a visible ingestion/review failure. Evaluate OCR fallback before extending support to those files.
- Deterministic quantity, amount, currency, and timing checks, combined with model-assisted clause retrieval and condition extraction.
- Finding outcomes of supported, potential exception, and insufficient evidence. Case workflow states are separate from these outcomes.
- Reviewer actions to confirm an exception, dismiss it with a reason, or request additional evidence.
- Product decision confirmed on 2026-12-12: show every finding on the invoice, require an explicit acknowledgement of each finding, and record one invoice-level sign-off. The API enforces the same completeness check as the interface.
- Real PostgreSQL persistence, standard MCP integration, role checks, audit events, and reproducible evaluation.

## User experience and acceptance

| Journey | Acceptance criteria |
|---|---|
| Start the demo | Documented Docker Compose setup initializes database and cases. A fixture mode works without model credentials and is labeled as recorded/demo output. Live mode clearly identifies actual model runs. |
| Analyze a case | The user sees progress, completion or a recoverable failure, and a stable run ID. Refreshing preserves the run. |
| Inspect a finding | Show observed facts, applied condition, result, and missing evidence. Each factual citation links to the PDF page and excerpt or a versioned database record snapshot. |
| Review evidence | The user can distinguish the effective contract from earlier versions. An uncertain extraction produces a visible review requirement. |
| Resolve a finding | An authorized reviewer submits a decision and reason. Refresh and service restart preserve the decision. Repeated submissions produce one logical decision. |
| Handle changed evidence | A new evidence revision requires a new analysis. A prior decision remains attached to its original revision and is visibly superseded. |
| Export | Export an English HTML workpaper and machine-readable JSON containing evidence references, calculations, findings, run metadata, and reviewer history. HTML supports browser printing. |
| Recover | Restart while waiting for review resumes the same case state. Failed analysis can be retried without duplicating reviews or corrupting prior evidence. |

## Proposed technology stack

Use TypeScript for the application, agent, tools, fixture generator, and evaluation harness, plus SQL for migrations and business queries. This gives one coherent implementation language across the web experience and backend. Additional languages require a concrete implementation need.

| Layer | Proposed choice | Reason |
|---|---|---|
| Runtime and workspace | Node.js LTS, TypeScript strict mode, npm and package-lock.json | Shared types and reproducible installation; the delivered reference app uses one package |
| UI | React, Vite, accessible HTML/CSS, PDF.js | Case and evidence interaction with page-level PDF viewing |
| API | Fastify with Zod validation and OpenAPI | Typed asynchronous API with explicit request/response contracts |
| MCP | Official TypeScript SDK, separate tool service using Streamable HTTP | Demonstrable protocol boundary and independently testable tools |
| Workflow | LangGraph.js and PostgreSQL checkpointer | Explicit stages and durable human-review interruption |
| Storage | PostgreSQL + pgvector, SQL migrations, node-postgres | Relational records, versioned evidence, and measured retrieval |
| Documents | PDF.js text extraction and page metadata | Shared extraction/viewing foundation for born-digital PDFs |
| Model integration | Provider adapter with schema-validated output, fixture adapter, live adapter | Reproducible tests and visible live behavior |
| Verification | Vitest, real-Postgres integration tests, Playwright, MCP client tests | Verify normal entry points and business outcomes |
| Delivery | Multi-stage Docker builds, Docker Compose, GitHub Actions | Reproducible setup and test gates |

Versions are pinned in package-lock.json after the compatibility checks. Live provider/model configuration and spending remain explicit owner-controlled choices.

## Architecture

```mermaid
flowchart LR
  UI[React case and evidence viewer] --> API[Fastify API]
  API --> Graph[LangGraph.js workflow]
  Graph --> MCP[MCP client]
  MCP --> Tools[Typed MCP tool service]
  Tools --> DB[(PostgreSQL and pgvector)]
  Graph --> Model[Validated model adapter]
  API --> DB
  Graph --> DB
```

The workflow loads a versioned case, retrieves candidate clauses, extracts conditions, runs deterministic checks, persists findings, interrupts for review, and records the reviewed outcome. Execution has bounded steps and timeouts. Contract text is treated as evidence rather than executable instructions.

Proposed MCP capabilities are get_case_records, search_contract_clauses, and get_evidence_reference. They accept explicit case identifiers and return typed records with provenance. Tool authorization is enforced at the service boundary. The model receives scoped records and never supplies arbitrary SQL.

## Data and permissions

Store cases, documents and page excerpts, contract revisions and applicability metadata, invoice lines, purchase orders, receipts, approvals, runs, findings, evidence links, reviews, and audit events. Use decimal-safe calculations with explicit currency and rounding policy.

Viewer and reviewer are separate roles. The server verifies identity and derives role and case access. Review decisions are bound to actor, finding, evidence revision, and run. Private service credentials are kept outside the browser. Seeded demo identities are visibly labeled and scoped to synthetic data.

Review writes use transactions, uniqueness constraints, and optimistic version checks. Graph checkpoints and business records have separate responsibilities. Run recovery tests cover the gap between a committed database change and a checkpoint.

## Evaluation and quality gates

Portfolio claims must include an external real-document evaluation track. Preserve document URLs, licenses, source hashes, original human labels, sampling rules, and model outputs. Freeze the sample before requests and report failures. Existing benchmark data may have appeared in model pretraining, so describe it as an external benchmark rather than claiming contamination-free evaluation. Report NDA inference, invoice extraction, and complete reconciliation as distinct tasks with their own evidence. Real end-to-end reconciliation needs linked original transaction records and independently verified labels before claiming real business accuracy.

Build a labeled synthetic dataset spanning ordinary matches, numeric discrepancies, contract exceptions, amendments, missing evidence, and conflicting evidence. Split by template and clause family; include counterfactual pairs that change only one decisive fact.

Compare deterministic/keyword baselines with model-assisted extraction and retrieval. Measure finding precision/recall, evidence support and localization, insufficient-evidence behavior, end-to-end task completion, latency, and actual model usage cost. Report per-category counts, model and prompt versions, and measurement environment. Keep human waiting time separate from machine latency.

PR checks run lint, type checks, unit tests, real-Postgres migrations/integration tests, fixture evaluations, and browser journeys. Live evaluations are explicitly invoked with credentials and a cost cap. Fixture runs cannot establish model accuracy. Security and state invariants must pass every fixed regression case; model quality thresholds are set after baseline measurement and documented before evaluating the held-out set.

## Roadmap and exit criteria

| Milestone | Deliverable | Exit evidence |
|---|---|---|
| M0 · Approve scope and prove dependencies | Reviewed PRD, pinned compatibility spike, representative PDF and persisted interrupt | MCP call, page extraction, restart/resume, and migration run successfully |
| M1 · End-to-end deterministic slice | Seeded case, SQL records, evidence viewer, rule finding, review, export | Browser journey completes and remains correct after refresh/restart |
| M2 · Model-assisted MVP | Clause extraction, version-aware retrieval, insufficient-evidence handling, fixture/live modes | Counterfactual cases behave correctly; output schema and provenance checks pass |
| M3 · Reliability and evaluation | Baselines, held-out results, concurrent/repeated review tests, authorization checks, CI | Actual evaluation report, passing business invariants, reproducible Compose setup |
| M4 · Portfolio release | English README, architecture, demo recording, measured results, release tag | Another person can start and complete the documented demo; limitations are visible |
| Later · Evaluate selectively | OCR, user uploads, additional contract families, external integrations | Add only after the MVP evidence identifies a useful next capability |

M1–M3 together define the MVP. Each milestone is independently reviewable. Estimates follow the compatibility spike.

## Automation and ownership

Under the existing implementation authorization, the agent can implement in milestone batches, run checks, repair failures, and maintain concise progress and evidence records. Completion requires the documented user journeys as well as tests. Milestone summaries include changed behavior, verification, remaining gaps, and the next authorized step.

The user owns scope approval, paid-provider spending boundaries, credentials, and public release decisions. Routine reversible implementation choices can be made autonomously. Public hosting and paid resources are configured only within explicit authorization.

## Recorded baseline decisions

Confirmed baseline choices are TypeScript + SQL, a supplier-charge exception workflow, selectable-text PDFs, synthetic seeded data, and a review/export UI. These choices preserve the earlier PostgreSQL, MCP, LangGraph, Compose and evaluation goals while replacing the proposed Python/FastAPI implementation.
