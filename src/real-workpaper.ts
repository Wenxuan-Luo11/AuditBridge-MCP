import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import type { RealReport } from "./real-review.js";
export const paperCss = readFileSync(new URL("./design.css", import.meta.url), "utf8");
export type WorkpaperCrop = { id: string; invoice_reference: string; metadata: Record<string, unknown>; image_png: Buffer };
const safe = (value: unknown) => String(value ?? "Not recorded").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const sourceLink = (url: string, page: number) => {
  try { const parsed = new URL(url); return parsed.protocol === "https:" ? safe(`${parsed.href}#page=${page}`) : "#"; }
  catch { return "#"; }
};
export function renderRealWorkpaper(report: RealReport, crops: WorkpaperCrop[]) {
  const sections = report.invoices.map(item => {
    const invoice = item.invoice;
    const review = report.reviews?.find(row => row.invoice_reference === invoice.reference);
    const findings = review && Array.isArray(review.findings) ? review.findings as { code: string; label: string; reason: string }[] : item.findings;
    const figures = crops.filter(crop => crop.invoice_reference === invoice.reference).map(crop => {
      const meta = crop.metadata;
      const digest = createHash("sha256").update(crop.image_png).digest("hex");
      if (digest !== meta.imageSha256 || crop.image_png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a")
        return `<p class="notice">Source crop ${safe(crop.id)} failed integrity verification and was omitted. Inspect the original page.</p>`;
      return `<figure><img alt="${safe(meta.label)} — page ${safe(meta.page)}, occurrence ${safe(meta.ordinal)}" src="data:image/png;base64,${crop.image_png.toString("base64")}">
        <figcaption>${safe(meta.label)} · page ${safe(meta.page)} · occurrence ${safe(meta.ordinal)} of ${safe(meta.occurrences)}.
        ${meta.reviewRequired ? "Repeated or uncertain match: review the field label in context." : "Verify the original context."}
        <br>Crop SHA-256: <code>${digest}</code><br>Source SHA-256: <code>${safe(meta.sourceHash)}</code></figcaption></figure>`;
    }).join("");
    return `<section class="paper-invoice"><p class="kicker">Original document / Invoice record</p><h2>Invoice ${safe(invoice.reference)}</h2><p>${safe(invoice.supplier)} · ${money(invoice.amountCents)} USD</p>
      <dl><dt>Invoice date</dt><dd>${safe(invoice.date)}</dd><dt>Printed due date</dt><dd>${safe(invoice.dueDate)}</dd>
      <dt>Review status</dt><dd>${safe(review?.decision ?? "Awaiting human review")}</dd>
      <dt>Execution state</dt><dd>${safe(report.workflows?.[invoice.reference]?.phase ?? "Not started")}</dd></dl>
      <p><a href="${sourceLink(report.source.invoiceUrl, invoice.page)}">Original invoice · page ${invoice.page}</a></p>
      <h3>Independent payment candidates</h3><div class="table-wrap" role="region" aria-label="Payment candidates" tabindex="0"><table><thead><tr><th>Check</th><th>Posting date</th><th>Amount</th><th>Project</th><th>Source</th></tr></thead><tbody>
      ${item.candidates.map(p => `<tr><td>${safe(p.check)}</td><td>${safe(p.date)}</td><td>${money(p.amountCents)}</td><td>${safe(p.project)}</td>
      <td><a href="${sourceLink(report.source.ledgerUrl, p.page)}">Ledger page ${p.page}</a></td></tr>`).join("")}</tbody></table></div>
      <h3>${review ? "Reviewed findings" : "Findings requiring review"}</h3><ul>${findings.map(f => `<li><strong>${safe(f.label)}</strong>: ${safe(f.reason)}</li>`).join("")}</ul>
      <h3>Reviewer record</h3>${review ? `<p>${safe(review.decision)} · ${safe(review.reason)}</p><p>Selected check: ${safe(review.selected_check)}<br>
      Reviewer: ${safe(review.actor)} · ${safe(review.reviewed_at)}<br>Acknowledged findings: ${safe(JSON.stringify(review.acknowledged_findings))}<br>
      Review snapshot: ${safe(review.snapshot_id)}</p>` : "<p>No reviewer decision is recorded. This workpaper is unsigned.</p>"}
      <h3>Original source crops</h3>${figures || "<p>No indexed crops are available. Inspect the original source pages.</p>"}</section>`;
  }).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>AuditBridge workpaper — ${safe(report.id)}</title><style>${paperCss}</style></head><body><main class="sheet"><p class="kicker">AuditBridge / Original evidence pack</p><h1>AuditBridge audit workpaper</h1>
    <p><strong>${report.signedOff ? "All invoice reviews recorded" : "Pending human review — unsigned items remain"}</strong></p>
    <p>Snapshot: <code>${safe(report.id)}</code><br>Source analysis timestamp: ${safe(report.generatedAt)}</p>
    <p>${safe(report.disclosure)}</p><p>${safe(report.source.scope)}</p>
    <p class="notice">This is a review evidence pack, not a payment instruction or a legal/compliance certification. Known-target crop localization does not establish transaction-linkage accuracy.</p>
    <h2>Source provenance</h2><p>Invoice packet SHA-256: <code>${safe(report.source.invoiceSha256)}</code><br>Ledger packet SHA-256: <code>${safe(report.source.ledgerSha256)}</code></p>
    ${sections}</main></body></html>`;
}
