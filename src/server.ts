import { paperCss } from "./real-workpaper.js";
import { pageStart, pageEnd } from "./frame.js";
import { randomUUID } from "node:crypto";
import { timingSafeEqual } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import Fastify from "fastify";
import { z } from "zod";
import { contractPdf, db, getRecord, invoicePdf, seed } from "./store.js";
import { makeWorkflow } from "./workflow.js";
import { registerRealReconciliationRoutes } from "./real-reconciliation-routes.js";
import { makeRealWorkflow } from "./real-workflow.js";
import { registerEvidenceRoutes } from "./evidence-routes.js";
import { registerChargeDiagnosticRoutes } from "./charge-diagnostic-view.js";
import { renderPortfolio } from "./portfolio.js";
import { registerCamdenRoutes } from "./camden-routes.js";

await seed();
const workflow = await makeWorkflow();
const realWorkflow = await makeRealWorkflow(db);
let recoveringRealWorkflow = false;
const recoverRealWorkflow = async () => {
  if (recoveringRealWorkflow) return;
  recoveringRealWorkflow = true;
  try { await realWorkflow.recover(); }
  catch { console.error(JSON.stringify({ event: "real_workflow_recovery_unavailable" })); }
  finally { recoveringRealWorkflow = false; }
};
const recoveryTimer = setInterval(recoverRealWorkflow, 30000);
recoveryTimer.unref();
await db.query("UPDATE runs SET status='failed', error='The service restarted during analysis. Start a new run.' WHERE status='running'");
const app = Fastify({ logger: { redact: ["req.headers.authorization"] } });
registerRealReconciliationRoutes(app, db, realWorkflow);
registerEvidenceRoutes(app, db);
registerChargeDiagnosticRoutes(app);
registerCamdenRoutes(app);
const reviewerKey = process.env.REVIEWER_KEY;
if (!reviewerKey || !process.env.INTERNAL_KEY) throw new Error("Service and reviewer keys are required.");
const uuid = z.uuid();
const safe = (value: string) => value.replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));

app.setErrorHandler((error, request, reply) => {
  if (error instanceof z.ZodError) return reply.code(400).send({ message: "Invalid request." });
  request.log.error(error);
  return reply.code(500).send({ message: "The request could not be completed." });
});
app.get("/health", async () => { await db.query("SELECT 1"); return { status: "ok" }; });
const designCss = await readFile(new URL("./design.css", import.meta.url), "utf8");
app.get("/design.css", async (_, reply) => reply.type("text/css").send(designCss));
app.get("/portfolio", async (_, reply) => reply.type("text/html; charset=utf-8").send(renderPortfolio()));
app.get("/api/evaluation", async (_, reply) => {
  const report = JSON.parse(await readFile(new URL("../evals/real-summary.json", import.meta.url), "utf8"));
  return reply.send(report);
});
app.get("/evaluation", async (_, reply) => {
  const report = JSON.parse(await readFile(new URL("../evals/real-summary.json", import.meta.url), "utf8"));
  return reply.type("text/html; charset=utf-8").send(
    `${pageStart("External real-document evaluation", "/evaluation", "Evaluation / External benchmark")}<h1>External real-document evaluation</h1>
    <section><p class="kicker">Document classification</p><h2>ContractNLI</h2><p>Original human labels · ${report.samples} real NDA documents</p>
    <p>Label accuracy: ${Math.round(report.accuracy * 100)}%. Macro-F1: ${report.macroF1.toFixed(3)}.</p>
    <p>Mean machine latency ${Math.round(report.meanLatencyMs)} ms · descriptive p95 ${report.descriptiveP95LatencyMs} ms · estimated provider cost $${report.estimatedUSD.toFixed(5)}.</p></section><section><h2>PDF evidence localization</h2><p>Original PDF text extraction located 11 of 19 human evidence spans. Automatic OCR recovered
    ${report.extraction.ocrExactMatches} exact spans, with ${report.extraction.ocrIncludingReviewCandidates - report.extraction.ocrExactMatches} additional candidate requiring review of a misread list marker.</p>
    </section><section><h2>Real payment report versus PostgreSQL</h2>
    <p>${report.payments.matchedRows} of ${report.payments.parsedPDFRows} PDF rows matched the original CSV records imported into SQL.
    ${report.payments.unmatchedSQLRows} additional SQL rows require source-coverage review.</p>
    <p><a href="${safe(report.payments.source)}">Original council payment reports</a></p>
    </section><section><h2>Original scanned invoices: OCR regression</h2>
    <p>Three public supplier invoices required OCR. A printed 18.5% rate was read as 185%.
    Word-level uncertainty now requests source review; the extracted number is not silently corrected.</p>
    <p><strong>Full business acceptance has not passed.</strong> The available separate spend attachment is annual aggregate data
    for a different year. A linked original invoice and independent transaction-level ledger are still required.</p>
    <p>This evaluates contract-text inference. Complete invoice and transaction reconciliation requires its own real linked records and human labels.</p>
    <p><a href="https://stanfordnlp.github.io/contract-nli/">Original dataset and CC BY 4.0 attribution</a> ·
    <a href="/api/evaluation">Download metric details</a></p></section><details><summary>Full recorded metrics</summary><pre>${safe(JSON.stringify(report, null, 2))}</pre></details>${pageEnd}`);
});
app.get("/api/cases", async () => (await db.query("SELECT facts FROM cases ORDER BY id")).rows.map(row => row.facts));
app.get<{ Params: { id: string } }>("/api/cases/:id/runs", async req => (await db.query(
  `SELECT r.id, r.mode, r.status, r.evidence, r.error, r.created_at, v.decision, v.reason,
    r.revision <> c.revision AS superseded FROM runs r JOIN cases c ON c.id=r.case_id
    LEFT JOIN reviews v ON v.run_id=r.id WHERE r.case_id=$1 ORDER BY r.created_at DESC`, [req.params.id])).rows);
app.get("/api/contract.pdf", async (_, reply) => reply.type("application/pdf").send(Buffer.from(await contractPdf())));
app.get<{ Params: { id: string } }>("/api/runs/:id/invoice.pdf", async (req, reply) => {
  const id = uuid.parse(req.params.id);
  const evidence = (await db.query("SELECT evidence FROM runs WHERE id=$1", [id])).rows[0]?.evidence;
  if (!evidence?.record) return reply.code(404).send({ message: "Snapshot invoice is unavailable." });
  return reply.type("application/pdf").send(Buffer.from(await invoicePdf(evidence.record)));
});
app.get<{ Params: { id: string } }>("/api/cases/:id/invoice.pdf", async (req, reply) => {
  const record = await getRecord(req.params.id);
  return record ? reply.type("application/pdf").send(Buffer.from(await invoicePdf(record))) : reply.code(404).send();
});
app.post<{ Params: { id: string } }>("/api/cases/:id/runs", async (req, reply) => {
  const { mode } = z.object({ mode: z.enum(["rules", "fixture", "live"]) }).parse(req.body);
  if (mode === "live" && process.env.ENABLE_LIVE_MODEL !== "true") {
    return reply.code(403).send({ message: "Live analysis is disabled for this deployment." });
  }
  const record = await getRecord(req.params.id);
  if (!record) return reply.code(404).send({ message: "Case not found." });
  const id = randomUUID();
  await db.query("INSERT INTO runs (id,case_id,revision,mode,status) VALUES ($1,$2,$3,$4,'running')",
    [id, record.id, record.revision, mode]);
  // The synchronous run has a durable ID; failed runs can be repeated as a new attempt.
  try {
    const result = await workflow.run(id, record.id, mode);
    if (result.evidence.record.revision !== record.revision) throw new Error("Evidence changed during analysis.");
    await db.query(`WITH updated AS (
      UPDATE runs SET status='awaiting review', evidence=$2 WHERE id=$1 RETURNING id
    ) INSERT INTO audit_events (run_id,action,actor) SELECT id,'analysis completed','service' FROM updated`,
    [id, result.evidence]);
  } catch (error) {
    req.log.error(error);
    await db.query(`WITH updated AS (
      UPDATE runs SET status='failed', error=$2 WHERE id=$1 RETURNING id
    ) INSERT INTO audit_events (run_id,action,actor) SELECT id,'analysis failed','service' FROM updated`,
      [id, "Analysis failed. Try another run or check service logs."]);
  }
  return reply.code(201).send({ id });
});

app.post<{ Params: { id: string } }>("/api/runs/:id/review", async (req, reply) => {
  const input = Buffer.from(req.headers.authorization ?? "");
  const expected = Buffer.from(`Bearer ${reviewerKey}`);
  if (input.length !== expected.length || !timingSafeEqual(input, expected)) {
    return reply.code(403).send({ message: "A valid reviewer key is required." });
  }
  const id = uuid.parse(req.params.id);
  const review = z.object({ decision: z.enum(["Confirm exception", "Dismiss finding", "Request evidence"]),
    reason: z.string().trim().min(1).max(1000),
    acknowledgedFindings: z.array(z.string()).default([]) }).parse(req.body);
  const connection = await db.connect();
  try {
    await connection.query("BEGIN");
    const run = (await connection.query(`SELECT r.status, r.revision, r.evidence, c.revision AS current_revision
      FROM runs r JOIN cases c ON c.id=r.case_id WHERE r.id=$1 FOR UPDATE OF r, c`, [id])).rows[0];
    if (!run || run.revision !== run.current_revision || !["awaiting review", "reviewed"].includes(run.status)) {
      await connection.query("ROLLBACK");
      return reply.code(409).send({ message: "This run is unavailable for review or its evidence has changed." });
    }
    const findings = run.evidence?.findings ?? (run.evidence?.finding
      ? [{ ...run.evidence.finding, code: run.evidence.finding.code ?? "legacy_finding" }] : []);
    const required = findings.map((finding: { code: string }) => finding.code).sort();
    const acknowledged = [...new Set(review.acknowledgedFindings)].sort();
    if (JSON.stringify(required) !== JSON.stringify(acknowledged)) {
      await connection.query("ROLLBACK");
      return reply.code(409).send({ message: "Review and acknowledge every finding before signing off the invoice." });
    }
    if (run.status === "reviewed") {
      const previous = (await connection.query("SELECT decision,reason FROM reviews WHERE run_id=$1", [id])).rows[0];
      if (previous.decision !== review.decision || previous.reason !== review.reason) {
        await connection.query("ROLLBACK");
        return reply.code(409).send({ message: "A different decision is already recorded." });
      }
    } else {
      await connection.query("INSERT INTO reviews (run_id,actor,decision,reason,acknowledged_findings) VALUES ($1,'demo-reviewer',$2,$3,$4)",
        [id, review.decision, review.reason, JSON.stringify(acknowledged)]);
      await connection.query("UPDATE runs SET status='reviewed' WHERE id=$1", [id]);
      await connection.query("INSERT INTO audit_events (run_id,action,actor) VALUES ($1,'review recorded','demo-reviewer')", [id]);
    }
    await connection.query("COMMIT");
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally { connection.release(); }
  try { await workflow.resume(id); } catch (error) {
    req.log.error(error);
    return reply.code(503).send({ message: "Decision saved. Resubmit the same decision to resume the workflow." });
  }
  return { status: "reviewed" };
});

app.get<{ Params: { id: string }; Querystring: { format?: string } }>("/api/runs/:id/export", async (req, reply) => {
  const id = uuid.parse(req.params.id);
  const data = (await db.query(`SELECT r.*, c.revision AS current_revision, to_jsonb(v) AS review,
    (SELECT jsonb_agg(to_jsonb(a) ORDER BY a.id) FROM audit_events a WHERE a.run_id=r.id) AS audit_events
    FROM runs r JOIN cases c ON c.id=r.case_id LEFT JOIN reviews v ON v.run_id=r.id WHERE r.id=$1`, [id])).rows[0];
  if (!data?.evidence) return reply.code(404).send({ message: "Evidence pack is unavailable." });
  const pack = { ...data, superseded: data.revision !== data.current_revision };
  if (req.query.format !== "html") return pack;
  const evidence = pack.evidence;
  const record = evidence.record;
  const amount = (cents: number) => new Intl.NumberFormat("en", {style: "currency", currency: record.currency}).format(cents / 100);
  const findings = evidence.findings ?? (evidence.finding ? [evidence.finding] : []);
  return reply.type("text/html; charset=utf-8").send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AuditBridge workpaper</title><style>${paperCss}</style></head><body><main class="sheet">
    <p class="kicker">AuditBridge / Synthetic evidence pack</p><h1>AuditBridge workpaper</h1><p>Synthetic demonstration evidence · ${safe(pack.mode)} · ${safe(pack.status)}</p>
    <p>Run <code>${safe(id)}</code> · evidence revision ${safe(String(pack.revision))}${pack.superseded ? " · Superseded" : ""}</p>
    <section><h2>${safe(record.id)} · ${safe(record.supplier)}</h2><p>Invoiced line total <strong>${amount(record.invoiceLineCents)}</strong></p><p>${record.invoiceQuantity} units × ${amount(record.invoiceUnitCents)} per unit + ${amount(record.feeCents)} freight = ${amount(record.invoiceQuantity * record.invoiceUnitCents + record.feeCents)} calculated.</p>
    <h3>Findings</h3><ul>${findings.map((f: {label: string; reason: string}) => `<li><strong>${safe(f.label)}</strong> · ${safe(f.reason)}</li>`).join("")}</ul>
    ${evidence.clause ? `<h3>Contract evidence</h3><p>${safe(evidence.clause.version)} · page ${evidence.clause.page}</p><blockquote>${safe(evidence.clause.text)}</blockquote>` : ""}</section>
    <section><h2>Reviewer record</h2>${pack.review ? `<p><strong>${safe(pack.review.decision)}</strong> · ${safe(pack.review.reason)}</p><p>${safe(String(pack.review.actor))} · ${safe(String(pack.review.reviewed_at ?? pack.review.created_at))}</p>` : "<p>Awaiting a recorded decision.</p>"}
    <h3>History</h3><ul>${(pack.audit_events ?? []).map((e: {action: string; actor: string}) => `<li>${safe(e.action)} · ${safe(e.actor)}</li>`).join("")}</ul></section>
    <details><summary>Complete snapshot data</summary><pre>${safe(JSON.stringify(pack, null, 2))}</pre></details></main></body></html>`);
});

const frontend = new URL("../dist/", import.meta.url);
const index = await readFile(new URL("index.html", frontend));
app.get("/", async (_, reply) => reply.type("text/html; charset=utf-8").send(index));
for (const name of await readdir(new URL("assets/", frontend))) {
  const file = await readFile(new URL(`assets/${name}`, frontend));
  const type = name.endsWith(".css") ? "text/css" : "text/javascript";
  app.get(`/assets/${name}`, async (_, reply) => reply.type(type).send(file));
}
await app.listen({ port: Number(process.env.PORT ?? 3000), host: process.env.HOST ?? "127.0.0.1" });
void recoverRealWorkflow();
