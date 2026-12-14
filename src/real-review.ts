import type { Pool } from "pg";
import { createHash } from "node:crypto";
import { z } from "zod";
import { reconcileInvoice, supplierKey } from "./real-reconciliation.js";

export type RealReport = { id: string; generatedAt: string; disclosure: string; source: { invoiceUrl: string; ledgerUrl: string;
  invoiceSha256: string; ledgerSha256: string; ledgerAuthority?: string; scope: string }; invoices: ReturnType<typeof reconcileInvoice>[];
  signedOff?: boolean; reviews?: Record<string, unknown>[];
  workflows?: Record<string, { threadId: string; phase: string; next: string[] }>;
  evidenceIndex?: { id: string; summary: unknown; regions: Record<string, unknown>[] } };
export class ReviewConflict extends Error {}
export const realReviewInput = z.object({ check: z.string().min(1).max(100).nullable().default(null),
  decision: z.enum(["Sign off invoice", "Request evidence"]), reason: z.string().trim().min(1).max(1000),
  acknowledgedFindings: z.array(z.string()).max(30) });

export function reviewEvidenceKey(item: ReturnType<typeof reconcileInvoice>) {
  const i = item.invoice;
  return JSON.stringify([[i.reference, i.supplier, i.date, i.dueDate, i.amountCents, i.currency, i.page],
    item.candidates.map(p => JSON.stringify([p.supplier, p.date, p.check, p.amountCents, p.project, p.page, p.invoiceReference])).sort(),
    item.findings.map(f => JSON.stringify([f.code, f.label, f.reason])).sort()]);
}
export async function applicableRealReview(db: Pool, report: RealReport, reference: string) {
  const item = report.invoices.find(item => item.invoice.reference === reference);
  if (!item) return;
  const rows = (await db.query(`SELECT v.*,r.report AS prior_report FROM real_invoice_reviews v
    JOIN real_invoice_reconciliations r ON r.id=v.snapshot_id WHERE v.invoice_reference=$1
    AND (v.snapshot_id=$2 OR (v.decision='Sign off invoice' AND v.invoice_hash=$3 AND v.ledger_hash=$4))
    ORDER BY (v.snapshot_id=$2) DESC,v.reviewed_at DESC`,
  [reference, report.id, report.source.invoiceSha256, report.source.ledgerSha256])).rows;
  for (const row of rows) {
    const prior = (row.prior_report as RealReport).invoices.find(item => item.invoice.reference === reference);
    if (prior && reviewEvidenceKey(prior) === reviewEvidenceKey(item)) {
      const { prior_report: _, ...review } = row;
      return review;
    }
  }
}

export function previewRealReview(report: RealReport, reference: string, check: string | null) {
  const item = report.invoices.find(item => item.invoice.reference === reference);
  if (!item) throw new ReviewConflict("This invoice is not in the evidence snapshot.");
  if (!check) return { findings: item.findings, selected: null };
  const candidates = item.candidates.filter(posting => posting.check === check);
  if (candidates.length !== 1) throw new ReviewConflict("Select a payment listed in this invoice's original evidence.");
  const selected = candidates[0];
  const findings = reconcileInvoice(item.invoice, [selected]).findings;
  findings[0] = { code: "linkage", label: "Review required",
    reason: `You selected check ${selected.check} from ${item.candidates.length} candidate(s). Verify same-transaction linkage in both original documents; selecting a payment is not proof of linkage.` };
  return { findings, selected };
}

export async function saveRealReview(db: Pool, snapshotId: string, reference: string, body: unknown) {
  const input = realReviewInput.parse(body);
  const connection = await db.connect();
  try {
    await connection.query("BEGIN");
    const report = (await connection.query("SELECT report FROM real_invoice_reconciliations WHERE id=$1 FOR UPDATE", [snapshotId]))
      .rows[0]?.report as RealReport | undefined;
    if (!report) throw new ReviewConflict("Evidence snapshot is unavailable.");
    await connection.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [report.source.invoiceSha256]);
    const preview = previewRealReview(report, reference, input.check);
    if (input.decision === "Sign off invoice" && !preview.selected) throw new ReviewConflict("Select and verify a payment before signing off.");
    const required = preview.findings.map(finding => finding.code).sort();
    const acknowledged = [...new Set(input.acknowledgedFindings)].sort();
    if (JSON.stringify(required) !== JSON.stringify(acknowledged)) throw new ReviewConflict("Acknowledge every displayed finding before saving the invoice review.");
    const previous = (await connection.query("SELECT * FROM real_invoice_reviews WHERE snapshot_id=$1 AND invoice_reference=$2", [snapshotId, reference])).rows[0];
    if (previous) {
      if (previous.decision !== input.decision || previous.reason !== input.reason || previous.selected_check !== input.check ||
          JSON.stringify([...previous.acknowledged_findings].sort()) !== JSON.stringify(acknowledged))
        throw new ReviewConflict("A different review is already recorded. Reopening requires a new evidence snapshot.");
      await connection.query("COMMIT");
      return previous;
    }
    const finalReview = await connection.query(`SELECT 1 FROM real_invoice_reviews
      WHERE invoice_hash=$1 AND invoice_reference=$2 AND decision='Sign off invoice'`,
    [report.source.invoiceSha256, reference]);
    if (finalReview.rowCount) throw new ReviewConflict("This source invoice already has a final review. Reopening a signed invoice is not supported in this MVP.");
    const latest = (await connection.query(`SELECT id FROM real_invoice_reconciliations
      WHERE report->'source'->>'invoiceSha256'=$1 ORDER BY created_at DESC,id DESC LIMIT 1`, [report.source.invoiceSha256])).rows[0];
    if (latest?.id !== snapshotId) throw new ReviewConflict("Newer evidence is available. Reload the latest snapshot before reviewing.");
    const item = report.invoices.find(item => item.invoice.reference === reference)!;
    const allocationKey = preview.selected ? createHash("sha256").update(JSON.stringify([
      new URL(report.source.ledgerUrl).origin,
      preview.selected.check, preview.selected.date, supplierKey(item.invoice.supplier), item.invoice.currency
    ])).digest("hex") : null;
    const result = await connection.query(`INSERT INTO real_invoice_reviews
      (snapshot_id,invoice_reference,invoice_hash,ledger_hash,supplier_key,selected_check,decision,reason,acknowledged_findings,findings,allocation_key,actor)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'demo-reviewer') RETURNING *`,
    [snapshotId, reference, report.source.invoiceSha256, report.source.ledgerSha256, supplierKey(item.invoice.supplier),
      input.check, input.decision, input.reason, JSON.stringify(acknowledged), JSON.stringify(preview.findings), allocationKey]);
    await connection.query("COMMIT");
    return result.rows[0];
  } catch (error) {
    await connection.query("ROLLBACK");
    if ((error as { code?: string }).code === "23505")
      throw new ReviewConflict("This invoice or payment already has a final allocation. Combined or partial payments need additional evidence.");
    throw error;
  } finally { connection.release(); }
}
