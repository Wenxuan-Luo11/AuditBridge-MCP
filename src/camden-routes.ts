import { pageStart, pageEnd } from "./frame.js";
import type { FastifyInstance } from "fastify";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { assessCamdenCase, camdenId, validateCamdenSnapshot } from "./camden.js";
import { moneyCents } from "./real-reconciliation.js";

const safe = (value: string | number) => String(value).replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
const money = (value: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(moneyCents(value) / 100);

export async function readCamdenThroughMcp(snapshotId?: string) {
  if (!process.env.MCP_URL || !process.env.INTERNAL_KEY) throw new Error("Evidence service is not configured.");
  const client = new Client({ name: "auditbridge-camden-reader", version: "0.1.0" });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(process.env.MCP_URL), {
      requestInit: { headers: { authorization: `Bearer ${process.env.INTERNAL_KEY}` } }
    }));
    const result = await client.callTool({ name: "get_camden_snapshot", arguments: snapshotId ? { snapshotId } : {} }, undefined, { timeout: 15000 });
    if (result.isError || !result.structuredContent || typeof result.structuredContent !== "object" || !("report" in result.structuredContent)) throw new Error("Invalid evidence response.");
    const report = result.structuredContent.report;
    return report === null ? null : validateCamdenSnapshot(report);
  } finally { await client.close(); }
}

export function registerCamdenRoutes(app: FastifyInstance, read = readCamdenThroughMcp) {
  for (const json of [false, true]) app.get<{ Querystring: { snapshot?: string; download?: string } }>(json ? "/api/camden" : "/camden", async (req, reply) => {
    const id = req.query.snapshot === undefined ? undefined : camdenId.parse(req.query.snapshot);
    let report;
    try { report = await read(id); }
    catch {
      const message = "Camden evidence is temporarily unavailable or failed integrity checks. Retry after the evidence service recovers.";
      return json ? reply.code(503).send({ message }) : reply.code(503).type("text/html").send(`${pageStart("Evidence unavailable", "/camden", "Camden County / Source availability")}<h1>Source unavailable</h1><p>${message}</p><a href="">Retry this snapshot</a>${pageEnd}`);
    }
    if (!report) return reply.code(404).type(json ? "application/json" : "text/html; charset=utf-8").send(json
      ? { message: "No reviewed Camden source snapshot has been imported." }
      : `${pageStart("Camden sources unavailable", "/camden", "Camden County / Source availability")}<h1>No reviewed Camden source snapshot has been imported.</h1><p>Ask the operator to import the reviewed Camden records and their source documents. Other cases are available in the portfolio.</p>${pageEnd}`);
    const cases = report.data.cases.map(assessCamdenCase);
    reply.header("cache-control", "no-store");
    if (json) {
      if (req.query.download === "1") reply.header("content-disposition", `attachment; filename="${report.id}.json"`);
      return { ...report, readPath: "Official MCP SDK → get_camden_snapshot → PostgreSQL", evaluatedCases: cases };
    }
    const answers = report.data.probe.groups.flatMap(g => g.answers), passed = answers.filter(a => a.passed).length;
    const cards = cases.map(c => {
      const group = report.data.probe.groups.find(g => g.id === c.id);
      const row = (reference: string, amount: string, selected: boolean) => `<tr class="${selected ? "allocation" : ""}"><th scope="row">${safe(reference)}${selected ? " (selected invoice)" : " (other invoice)"}</th><td>${safe(money(amount))}</td></tr>`;
      return `<section id="${safe(c.id)}"><h2>Invoice ${safe(c.invoiceReference)}</h2><p>${safe(c.supplier)} · ${safe(c.scope)}</p>
        <p><strong>${c.checks.allocatedAmountMatches ? "Allocated amount matches the invoice" : "Allocated amount differs from the invoice"}</strong> — this is not a contractual approval.</p>
        <p>Original invoice: ${safe(money(c.invoiceAmount))}. Gross ${safe(c.payerReference)}: ${safe(money(c.grossPayment))}.</p>
        ${c.checks.consolidatedPayment ? '<p class="notice"><strong>Consolidated payment:</strong> compare the selected allocation row, not the entire check. This view cannot allocate or sign off the payment.</p>' : ""}
        <table><caption>Original payer allocation rows</caption><thead><tr><th>Invoice reference</th><th>Allocated amount</th></tr></thead><tbody>${row(c.payerInvoiceReference, c.payerLineAmount, true)}${c.otherPayerRows.map(r => row(r.invoiceReference, r.amount, false)).join("")}</tbody></table>
        <p>Allocation rows sum to gross payment: ${c.checks.allocationSumMatchesGross ? "yes" : "no — review required"}.</p>
        <dl><dt>Supplier issue date</dt><dd>${safe(c.invoiceIssueDate)}</dd><dt>County row date (meaning not assumed)</dt><dd>${safe(c.payerRowDate)}</dd><dt>Payment record date</dt><dd>${safe(c.payerDate)}</dd></dl>
        <p>${safe(c.reviewNotes)}</p><p><a href="${safe(c.sourceUrl)}#page=${c.invoicePage}">Supplier invoice · page ${c.invoicePage}</a> · <a href="${safe(c.sourceUrl)}#page=${c.payerPages[0]}">County payer record · page ${c.payerPages[0]}</a></p>
        <details><summary>Recorded model interpretation and frozen checks</summary>${group ? group.answers.map(a => `<article class="${a.passed ? "check" : "check missed"}"><h3>${safe(a.id)} · ${safe(a.question)}</h3><p>Reference: ${safe(a.expected)} · Model: ${safe(a.predicted)} · Strict check: ${a.passed ? "passed" : "failed"}.</p><p>${safe(a.explanation)}</p>${a.citations.map(q => `<blockquote>${safe(q.quote)}<br><small>${safe(q.evidenceId)} · reviewed source transcription</small></blockquote>`).join("")}</article>`).join("") : "<p>No recorded model result for this case.</p>"}</details>
        <details><summary>Source provenance</summary><p>${safe(c.reviewMethod)}. Eligibility is based on distinct original issuer pages within the same publication PDF, not independent filenames.</p><code>${safe(c.sourceSha256)}</code></details></section>`;
    }).join("");
    return reply.type("text/html; charset=utf-8").send(`${pageStart("Camden source review", "/camden", "Camden County / Read-only evidence")}<h1>Camden source review</h1>
      <p><strong>Read-only original-record comparison · no invoice sign-off</strong></p><p>${cases.length} visually reviewed pairs from ${report.data.corpus.documents} downloaded documents (${report.data.corpus.pages.toLocaleString("en-US")} pages). The entire corpus is not a validated transaction dataset.</p>
      <p>Read path: browser → scoped MCP tool → immutable PostgreSQL snapshot. Bank clearing, fee entitlement and a final business decision are not established by matching amounts.</p>
      <nav class="jump" aria-label="Camden invoice index">${cases.map(c => `<a href="#${safe(c.id)}">${safe(c.invoiceReference)}</a>`).join("")}</nav><section><h2>Recorded semantic diagnostic: ${passed}/${answers.length} strict checks</h2><p>${safe(report.data.probe.labelSource)}</p><p>Two recorded strict failures remain visible: reimbursement-reference ambiguity and a missing supplier-side citation. These results are not a population financial accuracy rate.</p>
      <p>Model: ${safe(report.data.probe.model)} · recorded calls: ${report.data.probe.providerCalls} · estimated cost $${report.data.probe.estimatedUSD.toFixed(8)}. Viewing this page makes no model request.</p></section>
      ${cards}<section><h2>Continue the review</h2><p>Use the source links to resolve scope, fee-version and authorization gaps. Consolidated payments need a separate allocation-aware workflow; no existing invoice decisions were changed by this import.</p>
      <p>Snapshot ${safe(report.id)} · ${safe(report.importedAt)} · content SHA-256 <code>${safe(report.contentHash)}</code></p>
      <a href="/api/camden?snapshot=${safe(report.id)}&amp;download=1">Download this immutable snapshot JSON</a> · <a href="/portfolio">Return to portfolio</a></section>${pageEnd}`);
  });
}

