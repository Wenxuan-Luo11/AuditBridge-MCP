import { pageStart, pageEnd } from "./frame.js";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { applicableRealReview, previewRealReview, realReviewInput, ReviewConflict, saveRealReview, type RealReport } from "./real-review.js";
import { realReviewBrowserScript } from "./real-review-browser.js";
import type { RealWorkflow } from "./real-workflow.js";
import { evidenceDescriptors } from "./evidence-index.js";
import { renderRealWorkpaper, type WorkpaperCrop } from "./real-workpaper.js";

const safe = (value: string | number) => String(value).replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export function registerRealReconciliationRoutes(app: FastifyInstance, db: Pool, workflow: RealWorkflow) {
  const load = async (id?: string): Promise<RealReport | undefined> => {
    const report = (await db.query(id ? "SELECT report FROM real_invoice_reconciliations WHERE id=$1"
      : "SELECT report FROM real_invoice_reconciliations ORDER BY created_at DESC,id DESC LIMIT 1", id ? [id] : [])).rows[0]?.report as RealReport | undefined;
    if (!report) return;
    report.reviews = (await Promise.all(report.invoices.map(item => applicableRealReview(db, report, item.invoice.reference))))
      .filter((review): review is NonNullable<typeof review> => Boolean(review));
    report.signedOff = report.invoices.length > 0 && report.invoices.every(item => report.reviews!.some(review =>
      review.invoice_reference === item.invoice.reference && review.decision === "Sign off invoice"));
    report.workflows = Object.fromEntries(await Promise.all(report.invoices.map(async item =>
      [item.invoice.reference, await workflow.status(report.id, item.invoice.reference)])));
    const index = (await db.query("SELECT id,summary FROM evidence_index_runs WHERE snapshot_id=$1 ORDER BY created_at DESC,id DESC LIMIT 1", [report.id])).rows[0];
    if (index) report.evidenceIndex = { ...index, regions: (await db.query("SELECT id,invoice_reference,field,metadata FROM evidence_regions WHERE index_id=$1 ORDER BY invoice_reference,field,id", [index.id])).rows };
    return report;
  };
  const latest = () => load();
  app.get<{ Params: { snapshot: string }; Querystring: { format?: string; download?: string } }>("/api/real-reconciliation/:snapshot/export", async (req, reply) => {
    const id = z.uuid().parse(req.params.snapshot);
    const format = z.enum(["html", "json"]).default("json").parse(req.query.format);
    const report = await load(id);
    if (!report) return reply.code(404).send({ message: "Evidence snapshot is unavailable." });
    reply.header("cache-control", "no-store");
    if (format === "json") return report;
    const crops: WorkpaperCrop[] = report.evidenceIndex ? (await db.query(
      "SELECT id,invoice_reference,metadata,image_png FROM evidence_regions WHERE index_id=$1 ORDER BY invoice_reference,field,(metadata->>'ordinal')::integer",
      [report.evidenceIndex.id])).rows : [];
    if (req.query.download === "1") reply.header("content-disposition", `attachment; filename="auditbridge-${id}.html"`);
    return reply.type("text/html; charset=utf-8").send(renderRealWorkpaper(report, crops));
  });
  app.post<{ Params: { id: string; reference: string } }>("/api/real-reconciliation/:id/invoices/:reference/analyze", async (req, reply) => {
    const id = z.uuid().parse(req.params.id);
    try { return await workflow.synchronize(id, req.params.reference); }
    catch (error) {
      if (error instanceof ReviewConflict) return reply.code(409).send({ message: error.message });
      req.log.error(error);
      return reply.code(503).send({ message: "Durable analysis is unavailable. Retry after the evidence service recovers." });
    }
  });
  app.get("/real-review.js", async (_, reply) => reply.type("text/javascript").send(realReviewBrowserScript));
  app.get<{ Params: { id: string; reference: string }; Querystring: { check?: string } }>(
    "/api/real-reconciliation/:id/invoices/:reference/preview", async (req, reply) => {
      const id = z.uuid().parse(req.params.id);
      const report = (await db.query("SELECT report FROM real_invoice_reconciliations WHERE id=$1", [id])).rows[0]?.report;
      if (!report) return reply.code(404).send({ message: "Evidence snapshot is unavailable." });
      try { return previewRealReview(report, req.params.reference, req.query.check || null); }
      catch (error) { if (error instanceof ReviewConflict) return reply.code(409).send({ message: error.message }); throw error; }
    });
  app.post<{ Params: { id: string; reference: string } }>("/api/real-reconciliation/:id/invoices/:reference/review", async (req, reply) => {
    const key = process.env.REVIEWER_KEY;
    if (!key) throw new Error("REVIEWER_KEY is required.");
    const actual = Buffer.from(req.headers.authorization ?? ""), expected = Buffer.from(`Bearer ${key}`);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return reply.code(403).send({ message: "A valid reviewer key is required." });
    const id = z.uuid().parse(req.params.id);
    const input = realReviewInput.parse(req.body);
    try {
      // Validate before creating an irreversible review record. SQL still owns acknowledgement and allocation checks.
      const previous = (await db.query("SELECT 1 FROM real_invoice_reviews WHERE snapshot_id=$1 AND invoice_reference=$2", [id, req.params.reference])).rows[0];
      if (!previous) {
        await workflow.validate(id, req.params.reference);
        await workflow.synchronize(id, req.params.reference);
      }
      const saved = await saveRealReview(db, id, req.params.reference, input);
      try {
        const execution = await workflow.synchronize(id, req.params.reference);
        return { ...saved, workflow_sync_pending: false, workflow: execution };
      }
      catch (error) { req.log.error(error); return reply.code(503).send({ message: "Review saved. Workflow resume is pending; retry the identical review or wait for automatic recovery." }); }
    }
    catch (error) {
      if (error instanceof ReviewConflict) return reply.code(409).send({ message: error.message });
      req.log.error(error);
      return reply.code(503).send({ message: "Review could not be recorded. Retry after the evidence and persistence services recover." });
    }
  });
  app.get("/api/real-reconciliation", async (_, reply) => {
    const report = await latest();
    if (!report) return reply.code(404).send({ message: "No original invoice reconciliation has been imported." });
    return report;
  });
  app.get("/real-reconciliation", async (_, reply) => {
    const report = await latest();
    if (!report) return reply.code(404).type("text/html; charset=utf-8").send(`${pageStart("Original invoices unavailable", "/real-reconciliation", "MFDA / Source availability")}<h1>No original invoice reconciliation is available yet.</h1><p>The public-source invoice snapshot has not been imported into this local workspace. Ask the demo operator to load the pinned originals. No replacement transaction records have been generated.</p><p>You can still inspect the recorded charge diagnostic or explore the labeled synthetic workflow.</p>${pageEnd}`);
    const cards = report.invoices.map(item => {
      const evidenceButtons = evidenceDescriptors(report).filter(descriptor => descriptor.reference === item.invoice.reference)
        .map(descriptor => `<button type="button" data-evidence-snapshot="${safe(report.id)}" data-evidence-reference="${safe(item.invoice.reference)}" data-evidence-field="${safe(descriptor.field)}">Inspect ${safe(descriptor.label.toLowerCase())}</button>`).join(" ");
      const review = report.reviews?.find(review => review.invoice_reference === item.invoice.reference);
      const shownFindings = review && Array.isArray(review.findings)
        ? review.findings as { code: string; label: string; reason: string }[] : item.findings;
      const reviewForm = review ? `<h3>Recorded invoice review</h3><p><strong>${safe(String(review.decision))}</strong> · ${safe(String(review.reason))}</p>
        <p>Selected check: ${safe(String(review.selected_check ?? "None"))} · Reviewer: ${safe(String(review.actor))} · ${safe(String(review.reviewed_at))}</p>`
        : `<form data-snapshot="${safe(report.id)}" data-reference="${safe(item.invoice.reference)}"><h3>Review and sign off this invoice</h3>
        <label>Payment to verify <select name="check"><option value="">Unresolved — request evidence</option>${item.candidates.map(posting => `<option value="${safe(posting.check)}">${safe(posting.check)} · ${safe(posting.date)} · ${safe(money(posting.amountCents))}</option>`).join("")}</select></label>
        <p>Verify the selected payment against both original documents. This MVP supports one invoice per payment.</p>
        <fieldset class="acknowledgements"><legend>Acknowledge each finding</legend>${item.findings.map(finding => `<label><input type="checkbox" value="${safe(finding.code)}"> ${safe(finding.label)}: ${safe(finding.reason)}</label>`).join("")}</fieldset>
        <label>Invoice decision <select name="decision"><option>Request evidence</option><option>Sign off invoice</option></select></label>
        <label>Review reason <textarea name="reason" required maxlength="1000"></textarea></label>
        <label>Reviewer key <input name="key" type="password" required autocomplete="off"></label>
        <button type="submit" disabled>Save invoice review</button><p role="status" class="review-status"></p></form>`;
      return `<section id="invoice-${safe(item.invoice.reference)}"><p class="kicker">Original invoice</p><h2>Invoice ${safe(item.invoice.reference)}</h2>
      <p>${safe(item.invoice.supplier)} · ${safe(money(item.invoice.amountCents))} USD · Invoice date ${safe(item.invoice.date)}</p>
      <p class="flag"><strong>${safe(review ? String(review.decision) : item.status)}</strong></p>
      <p aria-live="polite" data-workflow-status="${safe(item.invoice.reference)}">Durable workflow: ${safe(report.workflows?.[item.invoice.reference]?.phase ?? "not started")}</p>
      <button type="button" data-workflow-snapshot="${safe(report.id)}" data-workflow-reference="${safe(item.invoice.reference)}">Run durable analysis</button>
      <p><a target="_blank" rel="noreferrer" href="${safe(report.source.invoiceUrl)}#page=${item.invoice.page}">Original invoice · page ${item.invoice.page}</a></p>
      <h3>Independent SQL payment candidates</h3>
      <div class="table-wrap" role="region" aria-label="Payment candidates" tabindex="0"><table><caption>Candidate postings</caption><thead><tr><th>Check</th><th>Posting date</th><th>Amount</th><th>Project</th><th>Evidence</th></tr></thead>
      <tbody>${item.candidates.map(posting => `<tr><td>${safe(posting.check)}</td><td>${safe(posting.date)}</td>
      <td>${safe(money(posting.amountCents))}</td><td>${safe(posting.project)}</td>
      <td><a target="_blank" rel="noreferrer" href="${safe(report.source.ledgerUrl)}#page=${posting.page}">Original ledger · page ${posting.page}</a></td></tr>`).join("")}</tbody></table></div>
      <h3>Locate source evidence</h3><div class="evidence-actions">${evidenceButtons}</div>
      <div class="evidence-panel" data-evidence-panel hidden aria-live="polite"></div>
      <h3>${review ? "Reviewed findings" : "Findings to review"}</h3><ul>${shownFindings.map(finding => `<li><strong>${safe(finding.label)}</strong>: ${safe(finding.reason)}</li>`).join("")}</ul>
      ${reviewForm}</section>`;
    }).join("");
    return reply.type("text/html; charset=utf-8").send(`${pageStart("Original invoice reconciliation", "/real-reconciliation", "MFDA / Original public documents")}
      <h1>Original invoice reconciliation</h1><p>Compare each original invoice with independently published payment postings. Inspect the source fields before recording a linkage decision.</p><nav class="jump" aria-label="Invoice index">${report.invoices.map(item => `<a href="#invoice-${safe(item.invoice.reference)}">${safe(item.invoice.reference)}</a>`).join("")}<a href="#export">Workpaper</a></nav>
      <p>${safe(report.disclosure)}</p><p>${safe(report.source.scope)}</p>
      <p class="notice">${report.signedOff ? "Every invoice in this snapshot has a recorded sign-off." : "This snapshot remains unsigned until every invoice has a recorded sign-off."}
      Analysis pauses in LangGraph with PostgreSQL checkpoints. SQL reviews and payment allocations remain authoritative;
      interrupted synchronization resumes automatically. Sign-off records a review; it does not initiate a payment.</p>
      ${cards}<h2 id="export">Snapshot workpaper</h2><details><summary>Source provenance</summary><p>Snapshot ${safe(report.id)} · ${safe(report.generatedAt)}</p>
      <p>Invoice packet SHA-256: <code>${safe(report.source.invoiceSha256)}</code></p>
      <p>Ledger packet SHA-256: <code>${safe(report.source.ledgerSha256)}</code></p></details>
      <p><a href="/api/real-reconciliation" download="real-invoice-workpaper.json">Download persisted evidence snapshot</a> ·
      <a href="/api/real-reconciliation/${report.id}/export?format=html" target="_blank" rel="noreferrer">Open printable audit workpaper</a> ·
      <a href="/api/real-reconciliation/${report.id}/export?format=html&amp;download=1">Download standalone HTML</a></p><script src="/real-review.js" defer></script>${pageEnd}`);
  });
}
