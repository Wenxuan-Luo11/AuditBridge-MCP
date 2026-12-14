# Open-source reuse and integration inventory

This inventory groups related dependencies into 12 capabilities rather than inflating the count with transitive packages. Upstream code is integrated through locked npm dependencies and container/CLI packages, not copied into an unmaintained fork.

| Group | Reused implementation | Integration in AuditBridge | Project-owned work |
|---|---|---|---|
| 1 | Fastify | `src/server.ts` and route registration | API contracts and error behavior |
| 2 | Zod | MCP/API input and output validation | Business schemas and allowed decisions |
| 3 | Official MCP TypeScript SDK | `src/tools.ts`, `src/workflow.ts`, real-source runner | Scoped evidence tools and authentication |
| 4 | LangGraph.js and PostgresSaver | `src/workflow.ts`, `src/real-workflow.ts` | Synthetic and real-source graphs, durable interruption, authoritative review resume and crash recovery |
| 5 | PostgreSQL, pgvector and node-postgres | `db/schema.sql`, `src/store.ts`, tools | Evidence tables, SQL filters, review transactions and constraints |
| 6 | PDF.js | `src/documents.ts` | Corruption detection and source-specific field adapters |
| 7 | Poppler | PDF rasterization in `src/documents.ts` | Local process isolation, timeouts and temporary-file cleanup |
| 8 | Tesseract | Word-level OCR and coordinates | Review warnings, evidence matching and uncertainty handling |
| 9 | csv-parse | `src/verify-real-payments.ts` | Original CSV normalization, provenance and SQL import |
| 10 | pdf-lib | `src/store.ts`, OCR smoke check | Labeled synthetic evidence and regression fixtures |
| 11 | React and Vite | `src/ui.tsx`, frontend build | Reviewer interface and feedback states |
| 12 | Docker Compose, Vitest and Playwright | Compose, unit tests and `e2e/` | Reproducible service topology and application-specific assertions |

Additional supporting tools include TypeScript, tsx and GitHub Actions configuration; these are not counted as separate product capabilities. Cloud CI has not yet been executed. Real-source analysis now also uses LangGraph/PostgresSaver. SQL remains authoritative for review and payment allocation; a pending-sync flag and recovery worker bridge the SQL commit and graph resume rather than pretending they are one atomic transaction.

## Why integration is still engineering work

A real example is the PDF path: PDF.js extracts native text; suspicious output triggers Poppler rendering and Tesseract OCR; AuditBridge retains word confidence and coordinates, then applies its own source-evidence rules. An original invoice exposed a misread 18.5% rate despite high average confidence. Reusing OCR did not remove the need for word-level uncertainty detection and a human review path.

Another example is the MCP path: the official SDK implements Streamable HTTP and tool transport; our authenticated tool constrains lookup to a source-file version; PostgreSQL supplies independently imported postings; our matcher preserves ambiguity rather than selecting whichever amount happens to agree.

Review persistence uses PostgreSQL transactions, row/advisory locks and unique indexes. We own the rules for complete acknowledgement, stale snapshots, retry equivalence, invoice identity and payment allocation. Reimplementing database concurrency would increase risk without differentiating the product.

## Rough value estimate

For the limited capabilities this reference app needs, reusing these building blocks plausibly avoids approximately **5–15 developer-days net** compared with implementing equivalent project-specific substitutes and debugging their integration. This is a judgment range, not measured project time, a delivery promise or a claim that mature protocol/PDF/database engines could be recreated in that time. Fully replacing those engines would require much more work and continued maintenance. The largest value is reliable protocol behavior, mature document handling, durable state and repeatable browser checks.

There is no controlled from-scratch implementation or token baseline, so a saved-token count or percentage would be invented. Reuse reduces the amount of infrastructure code we need to generate and debug, while documentation, integration and failure analysis still consume work. Product-specific correctness remains our responsibility.
