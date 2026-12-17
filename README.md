<div align="center">

# AuditBridge-MCP 🧾🔗
### Evidence-Backed Supplier Charge & Contract Review with Typed MCP Boundaries and Durable HITL

[![AuditBridge CI](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/workflows/ci.yml/badge.svg)](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-Fastify%20%2B%20React-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MCP SDK](https://img.shields.io/badge/MCP-Official%20TypeScript%20SDK-black.svg)](https://github.com/modelcontextprotocol/typescript-sdk)
[![Workflow: LangGraph.js](https://img.shields.io/badge/Workflow-LangGraph.js%20%2B%20Postgres-orange.svg)](https://github.com/langchain-ai/langgraphjs)
[![Database: PostgreSQL + pgvector](https://img.shields.io/badge/DB-PostgreSQL%20%2B%20pgvector-4169E1.svg?logo=postgresql&logoColor=white)](https://github.com/pgvector/pgvector)

*A locally runnable portfolio reference implementation for reviewing supplier charges across unstructured PDFs and structured payment ledgers—combining deterministic financial checks, scoped MCP tool contracts, and crash-recoverable human sign-off.*

[30-Second Example](#-the-30-second-example) • [Problem & Discovery](#-why-i-built-this-problem-discovery--scope) • [Requirements](#-requirements--acceptance-criteria) • [Architecture & Reuse](#-architecture--three-integration-patterns) • [Engineering Challenges](#-engineering-challenges--decisions) • [Evaluation](#-layered-evaluation--honest-failures) • [Quickstart](#-quickstart--reproduction)

---

</div>

## 📌 Executive Summary

**AuditBridge** is a locally runnable portfolio reference implementation for accounts-payable (AP) and audit reviewers who need to reconcile supplier charges across contracts, invoices, and structured payment records—and leave behind an inspectable, version-bound decision.

Instead of letting an LLM query raw databases or rubber-stamp financial claims, AuditBridge separates responsibilities: **deterministic code** handles amounts, dates, allocations, and transaction locks; **models** assist with clause interpretation and evidence linkage; **typed MCP tools** enforce scoped, source-versioned data access; and **PostgreSQL** serves as the authoritative store for human review decisions and offline audit workpapers.

> **Publication Scope:** This repository publishes the complete source code and reproducible local stack; it is not a hosted SaaS and does not redistribute original third-party financial PDFs or grant an open-source license on project code.

---

## ⚡ The 30-Second Example

In real public-sector payment records (Camden County), **Invoice `10015`** bills **`$7,345`**, while the corresponding county check totals **`$9,345`** (a consolidated payment covering multiple items), and nearby record **`10301`** belongs to a separate Finance Department scope.

A naive "invoice total == check total" rule fails immediately, while an unconstrained LLM risks hallucinating a match or silently approving out-of-scope spend. AuditBridge separates **invoice allocation lines** from **gross consolidated checks**, enforces **scope controls**, links every finding to **hash-verified source page crops**, requires **finding-by-finding acknowledgement** before sign-off, and keeps unresolved linkages explicitly visible rather than inventing certainty.

---

## 🖼️ Interface Preview

![AuditBridge portfolio and case library](docs/images/portfolio.png)

![Synthetic invoice review workspace](docs/images/synthetic-review.png)

*Screenshots show the local application across the shared navigation, synthetic review workspace, real-source reconciliation, diagnostics, and printable A4 workpaper export. Launch instructions are in [Quickstart](#-quickstart--reproduction) below.*

---

## 🎯 Why I Built This: Problem Discovery & Scope

AuditBridge evolved through a deliberate product and systems-engineering discovery loop rather than a fixed tech demo:

1. **From Generic Gateway to Concrete User Task:** The project started as a broad "enterprise MCP gateway" concept. I pivoted it to **cross-document and database reconciliation with durable human review**—a concrete workflow where tool boundaries, evidence provenance, and transactional integrity actually matter.
2. **Market & Method Trade-Off:** Researching existing reconciliation products, rule engines, and public datasets (DocILE, ContractNLI, Peppol/ERP patterns) clarified a core design boundary: **amounts, dates, quantities, and structured conditions belong in deterministic checks**; LLMs add value by interpreting unstructured contract prose, surfacing exceptions, and proposing evidence links.
3. **Scope Discipline:** Narrowed v1 from broad "tax, compliance, and risk" claims to **supplier charge and contract-condition review**, avoiding unverified regulatory scope.
4. **Source Qualification Shaped Implementation Scope:** Rejecting "AI generates test data, AI grades itself," I sourced real public contracts and municipal payment records. **Source qualification directly changed the architecture:**
   - The first 7 public contracts supported **clause interpretation** (amendment chains, effective dates, no-PO exceptions, redacted fees requiring an `unknown` verdict)—but lacked independent invoices, so they were *not* packaged as fake end-to-end financial cases.
   - Only after sourcing linked supplier invoices and independent county/municipal payment ledgers (processing **146 files / 1,304 pages / 586 OCR pages** to qualify **5 visually verified paired cases**) did transaction-level comparison enter scope.

---

## ✅ Requirements & Acceptance Criteria

Rather than listing buzzwords ("HITL", "idempotency", "audit logs"), each core requirement is implemented as verifiable system behavior:

| Requirement | System Behavior | Verification Method |
| :--- | :--- | :--- |
| **Prevent skipped findings** | Reviewers must acknowledge every server-computed finding before recording an invoice-level sign-off. | Frontend gate + Fastify/Zod server rejection of incomplete payloads |
| **Prevent duplicate processing** | Retrying an identical review request does not create duplicate logical decisions; conflicting concurrent requests are rejected. | SQL unique constraints + concurrency/retry unit & E2E tests |
| **Re-verify on evidence drift** | Decisions recorded against an older evidence snapshot cannot sign off a newer version. | Version-bound snapshot & stale-request rejection tests |
| **Survive restarts mid-review** | Analysis pauses durably while waiting for a human reviewer and resumes cleanly after container/process restart. | LangGraph PostgreSQL checkpointer + restart verification script |
| **Post-hoc auditability** | Exported workpapers bind to the exact snapshot, embedding hash-verified source crops, calculations, and review history (zero credentials/forms). | Offline standalone HTML & A4 print-layout E2E checks |
| **Explicitly surface missing proof** | Unresolved invoice-to-payment linkages and missing parent contracts remain visible; reviewers can request more evidence. | Real-source cases + counterfactual/redacted-clause tests |

*(Note: Request/response boundaries are validated with Zod and server-side business rules; formal OpenAPI spec generation remains a planned next step.)*

---

## 🏗️ Architecture & Three Integration Patterns

```mermaid
flowchart LR
  Browser[React + Vite<br/>Review Workspace] --> API[Fastify API + Zod]
  API --> Graph[LangGraph.js<br/>Durable Workflow]
  Graph --> Client[Official MCP Client]
  Client -->|Streamable HTTP| Tools[Standalone MCP<br/>Evidence Service]
  Tools --> PG[(PostgreSQL + pgvector)]
  Graph --> Models[DeepSeek + Qwen<br/>Embeddings API]
  Graph <-->|Checkpoints| PG
  API <-->|Authoritative SQL<br/>Decisions & Locks| PG
```

Instead of reinventing infrastructure, AuditBridge reuses mature open-source foundations (Fastify, Zod, Official MCP TypeScript SDK, LangGraph.js, PostgreSQL/pgvector, PDF.js, Poppler, Tesseract, React/Vite, Vitest, Playwright, Docker Compose—full inventory in [`REUSE.md`](REUSE.md)) and focuses engineering effort on **three high-stakes integration seams**:

### Pattern A: Turning Unreliable PDFs into Auditable Evidence
`PDF.js native extraction → completeness & raster-overlay check → Poppler render → Tesseract OCR → word-level bounding boxes & confidence → UI pixel-crop viewer`
- **What we had to solve:** Selectable text in a PDF does *not* guarantee the scanned body was extracted; high page-average OCR confidence can still hide catastrophic local errors (e.g., `18.5%` read as `185%`). AuditBridge preserves raw outputs, flags word-level financial uncertainty, and lets reviewers inspect the exact original pixels.

### Pattern B: Scoped, Traceable Model Data Access via MCP
`Fastify / LangGraph → Official MCP Client → Standalone MCP Evidence Server → PostgreSQL / pgvector`
- **What we had to solve:** The model never writes arbitrary SQL. All data access flows through typed, read-scoped MCP tools executing parameterized queries (including contract effective-date filtering on `pgvector` clause retrieval) with explicit source version metadata. *(Implemented as a scoped reference boundary, not a live enterprise ERP connector.)*

### Pattern C: Crash-Recoverable Human Review Across SQL & Workflow State
`PostgreSQL (Authoritative Review Decisions) ↔ LangGraph Checkpointer (Workflow Pause/Resume)`
- **What we had to solve:** *A workflow checkpoint does not make the business transaction and workflow resume atomic.* If PostgreSQL commits a reviewer's decision and the process crashes before LangGraph resumes, the two states diverge. AuditBridge treats **SQL as the single source of truth**, recording a pending-sync state and running automatic recovery on startup/read to reconcile interrupted resumes.

***

## 🛠️ Engineering Challenges & Decisions

Full reproducible records live in [`ISSUE_LEDGER.md`](ISSUE_LEDGER.md). Four representative challenges highlight the system's design:

| Challenge | Concrete Failure Observed | Resolution & Engineering Decision |
| :--- | :--- | :--- |
| **Illusion of native PDF extraction** | Scanned invoice bodies had small selectable annotations on top, tricking naive text extraction into reporting "success." | Added large-raster detection to trigger Poppler/Tesseract OCR and visual review, using small logos as negative controls. |
| **Silent local OCR errors in finance** | Printed `18.5%` rate on a scanned supplier invoice was OCR'd as `185%`, while overall page confidence remained high. | Added word-level uncertainty heuristics for financial tokens, preserving raw text and routing directly to original image crops. |
| **Broken source-independence assumptions** | A single PDF bundled both the supplier invoice and the county's payment record. | Replaced file-level assumptions with issuer, page-range, and review-record qualification rules. |
| **SQL vs. workflow resume race window** | Committed SQL approval could outpace an interrupted LangGraph resume across crashes or retries. | Made SQL authoritative with transactional locks, idempotency keys, and pending-sync recovery (verified via fault-injection tests). |

*Additional delivery lessons documented in [`ISSUE_LEDGER.md`](ISSUE_LEDGER.md): Windows file-lock batch recovery from verified cache, 390px mobile evidence-table overflow (`475px` → keyboard-accessible local scroll), and clean-checkout portability. Next-iteration takeaway: qualify a small document sample before scaling bulk downloads.*

***

## 📊 Layered Evaluation & Honest Failures

Engineering verification and model/data diagnostics are kept strictly separate—**failures are preserved as-is without label-tweaking or retry inflation.**

### 1. Engineering & Delivery Verification (Current Release)
- **58 unit tests** (Vitest) + **20 browser E2E tests** (Playwright Chromium) + production TypeScript build/typecheck.
- **Verified Cloud CI:** Independently passed all 58 unit tests, 20 E2E tests, Docker container startup, OCR check, and fixture evaluation on commit `61f8f0e` ([GitHub Actions Run #49419038823](https://github.com/Wenxuan-Luo11/AuditBridge-MCP/actions/runs/49419038823)).

### 2. Task-Specific External & Real-Document Diagnostics

| Evaluation Scope | Observed Result | What It Proves (and What It Doesn't) |
| :--- | :--- | :--- |
| **ContractNLI (12 real NDAs, human labels)** | **9/12 (75%)** accuracy, Macro-F1 `0.746`, mean latency `1.286s`, est. cost `$0.0045` | Real clause-inference baseline; small sample may overlap pretraining. |
| **JEA Original PDF Evidence Recovery** | Native **11/19** → OCR **18/19 exact** + 1 review candidate | Proves OCR pipeline recovers missed evidence spans on real scanned PDFs. |
| **MFDA Field Localization (3 public invoices)** | **15/15** target fields located across **16 occurrences** | Proves known-value coordinate localization & crop accuracy (not open-ended extraction). |
| **Camden Development Diagnostic (5 paired cases)** | **10/12** strict checks | Diagnostic under agent-authored reference answers; exposed 1 label ambiguity and 1 missing vendor citation. |
| **Miami Audit Exhibit (1 live charge case)** | **6/6** diagnostic checks | Single-case live reasoning check: flagged conflicting labor hours, cited both sources, refused to invent a recoverable amount. |

**Key Failure Learning:** On ContractNLI, errors involved label confusion where the model cited the *right* clause but drew the *wrong* semantic conclusion—proving that **correct citation does not guarantee correct judgment** (see [`evals/FAILURE_ANALYSIS.md`](evals/FAILURE_ANALYSIS.md) and [`evals/REAL_DATA.md`](evals/REAL_DATA.md); detailed run JSONs such as `real-evaluation-results.json` are local artifacts excluded from the repository).

***

## 👤 My Role & AI-Assisted Delivery

- **My Ownership:** I owned problem framing, scope pivots, evidence and source-qualification standards (e.g., selecting independent-ledger verification and finding-by-finding sign-off), public document sourcing, value/scope reviews, UI/UX acceptance, and release verification.
- **AI-Assisted Implementation:** Coding agents (coordinated via my [`aipm-skills`](https://github.com/Wenxuan-Luo11/aipm-skills) workflow) implemented the majority of the OCR heuristics, SQL constraints, LangGraph recovery adapters, frontend components, and test suites under my review and acceptance gates.

***

## 🚀 Quickstart & Reproduction

### 1. Default Synthetic Demo (Zero Model Credentials Required)
Requires **Docker** (with Docker Compose).
```bash
git clone https://github.com/Wenxuan-Luo11/AuditBridge-MCP.git
cd AuditBridge-MCP
docker compose up --build -d
```
Once running, open:
- **Portfolio Overview (5-min guided route):** `http://127.0.0.1:3100/portfolio`
- **Synthetic Review Workspace:** `http://127.0.0.1:3100` — Select **AB-104**, run **Recorded fixture**, inspect the July amendment, sign off using demo key `local-demo-reviewer`, and export the standalone HTML / A4 workpaper.

### 2. Public-Source Reconciliation (MFDA Official PDFs, No Model Keys)
Requires **Node.js** and **Docker**. Downloads two pinned official historical PDFs (~27 MB), verifies SHA-256 hashes, imports independent payment postings, and pauses real analysis for review:
```bash
npm ci
npm run demo:real
# Offline rerun using verified local cache:
# npm run demo:real -- --offline
```
Then open `http://127.0.0.1:3100/real-reconciliation` to inspect highlighted original pixels, repeated value matches, and unsigned public cases. *(Camden source review at `/camden` starts empty on a clean install unless separately held reviewed JSON and original PDFs are imported via `src/import-camden.ts`.)*

### 3. Run Tests & Evaluations Locally
```bash
npm ci
npm run build
npm test
npm run eval
npx playwright install chromium
npx playwright test
```

### 4. Optional Live Model & Embedding Mode
Configure an OpenAI-compatible endpoint in an ignored local `.env` (`ENABLE_LIVE_MODEL=true`, `MODEL_ENDPOINT`, `MODEL_NAME`, `MODEL_API_KEY`). Tested with SiliconFlow `DeepSeek-V4.1-Flash-1017` and `Qwen3-Embedding-0.6B` (1024-dim vectors with effective-date filtering via `node --import tsx src/index-embeddings.ts`). *Note: Qwen vector generation and `pgvector` querying are live-verified on the demo corpus; large-scale retrieval quality remains unbenchmarked.*

***

## 📚 Documentation, Boundaries & License

- **Key Docs:** [`DELIVERY_STATUS.md`](DELIVERY_STATUS.md) · [`PRD.md`](PRD.md) · [`ISSUE_LEDGER.md`](ISSUE_LEDGER.md) · [`REUSE.md`](REUSE.md) · [`VERIFICATION.md`](VERIFICATION.md) · [`evals/REAL_DATA.md`](evals/REAL_DATA.md) · [`evals/FAILURE_ANALYSIS.md`](evals/FAILURE_ANALYSIS.md)
- **Current Boundaries:** Independent business-value validation (reviewer time saved, anomaly-detection ROI), OpenAPI generation, dedicated lint gates, and multi-tenant production auth remain out of scope for this portfolio release.
- **License:** No open-source license is granted for this repository's project code. Third-party dependencies retain their respective licenses (listed in [`REUSE.md`](REUSE.md)). Public benchmark metadata retains original attribution; original financial PDFs and credentials are not distributed.
