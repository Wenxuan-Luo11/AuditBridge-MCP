import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { z } from "zod";
import { moneyCents } from "./real-reconciliation.js";
import { checkAcceptanceEvidence } from "./acceptance-evidence.js";

const text = z.string().min(1);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const camdenId = z.string().regex(/^camden-[a-f0-9]{24}$/);
export const camdenCaseSchema = z.object({
  id: text, documentId: z.string().regex(/^\d+$/), supplier: text, invoiceReference: text,
  invoiceAmount: text, invoiceIssueDate: date, invoicePage: z.number().int().positive(),
  payerPages: z.array(z.number().int().positive()).min(1), payerReference: text, payerDate: date,
  payerRowDate: date, payerInvoiceReference: text, payerLineAmount: text, grossPayment: text,
  scope: text, reviewNotes: text, otherPayerRows: z.array(z.object({ invoiceReference: text, amount: text })),
  sourceUrl: z.url().refine(value => {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "www.co.camden.ga.us" && /^\/DocumentCenter\/View\/\d+\//.test(url.pathname);
  }),
  sourceSha256: z.string().regex(/^[a-f0-9]{64}$/), sourcePageCount: z.number().int().positive(), reviewMethod: text
});
export type CamdenCase = z.infer<typeof camdenCaseSchema>;
export function assessCamdenCase(value: CamdenCase) {
  const c = camdenCaseSchema.parse(value);
  if (!new URL(c.sourceUrl).pathname.startsWith(`/DocumentCenter/View/${c.documentId}/`)) throw new Error("Document identity mismatch.");
  const sourceEligibility = checkAcceptanceEvidence({
    invoice: { kind: "original_invoice", sha256: c.sourceSha256, sourceUrl: `${c.sourceUrl}#page=${c.invoicePage}` },
    ledger: { origin: "independent_system", granularity: "transaction", sha256: c.sourceSha256, sourceUrl: `${c.sourceUrl}#page=${c.payerPages[0]}` },
    linkage: { invoiceReference: c.invoiceReference, ledgerReference: `${c.payerReference} / ${c.payerInvoiceReference}`,
      explanation: c.reviewNotes, reviewedBy: c.reviewMethod },
    bundledEvidenceReview: { invoiceIssuer: c.supplier, ledgerIssuer: "Camden County Board of Commissioners accounts payable",
      invoicePages: [c.invoicePage], ledgerPages: c.payerPages, containerPageCount: c.sourcePageCount,
      explanation: "Distinct original issuer pages were visually inspected in the official publication bundle.", reviewedBy: c.reviewMethod }
  });
  if (!sourceEligibility.eligibleForBusinessAcceptance) throw new Error("Source review is incomplete.");
  const invoice = moneyCents(c.invoiceAmount), allocation = moneyCents(c.payerLineAmount), gross = moneyCents(c.grossPayment);
  const other = c.otherPayerRows.reduce((sum, row) => sum + moneyCents(row.amount), 0);
  return { ...c, checks: {
    allocatedAmountMatches: invoice === allocation, allocationSumMatchesGross: allocation + other === gross,
    consolidatedPayment: c.otherPayerRows.length > 0, dateFieldsDiffer: c.invoiceIssueDate !== c.payerRowDate
  }, automaticSignOff: false as const };
}
const answer = z.object({ id: text, question: text, expected: text, predicted: text, explanation: text,
  citations: z.array(z.object({ evidenceId: text, quote: text })).min(1), requiredEvidenceIds: z.array(text),
  exactCitations: z.boolean(), requiredEvidence: z.boolean(), passed: z.boolean() });
export const camdenDataSchema = z.object({
  version: z.literal(1), scope: text,
  corpus: z.object({ documents: z.number().int().positive(), pages: z.number().int().positive(), ocrPages: z.number().int().nonnegative() }),
  cases: z.array(camdenCaseSchema).min(1).max(50),
  probe: z.object({ model: text, providerCalls: z.number().int().nonnegative(), inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(), estimatedUSD: z.number().nonnegative(), sourceResultSha256: z.string().regex(/^[a-f0-9]{64}$/),
    labelSource: text, groups: z.array(z.object({ id: text, evidence: z.array(z.object({ id: text, text })), answers: z.array(answer) })) })
});
export type CamdenData = z.infer<typeof camdenDataSchema>;
export function prepareCamdenData(value: unknown) {
  const data = camdenDataSchema.parse(value);
  if (new Set(data.cases.map(c => c.id)).size !== data.cases.length) throw new Error("Duplicate case identity.");
  for (const c of data.cases) assessCamdenCase(c);
  const normalize = (value: string) => value.replace(/\s+/gu, " ").trim();
  if (new Set(data.probe.groups.map(g => g.id)).size !== data.probe.groups.length) throw new Error("Duplicate probe group.");
  for (const group of data.probe.groups) {
    if (!data.cases.some(c => c.id === group.id) || new Set(group.evidence.map(e => e.id)).size !== group.evidence.length
      || new Set(group.answers.map(a => a.id)).size !== group.answers.length) throw new Error("Probe identity mismatch.");
    for (const a of group.answers) {
      const exact = a.citations.every(c => group.evidence.some(e => e.id === c.evidenceId && normalize(e.text).includes(normalize(c.quote))));
      const required = a.requiredEvidenceIds.every(id => a.citations.some(c => c.evidenceId === id));
      if (a.exactCitations !== exact || a.requiredEvidence !== required || a.passed !== (exact && required && a.expected === a.predicted))
        throw new Error("Probe score does not match the recorded evidence.");
    }
  }
  const contentHash = createHash("sha256").update(JSON.stringify(data)).digest("hex");
  return { id: `camden-${contentHash.slice(0, 24)}`, contentHash, data };
}
export const camdenSnapshotSchema = z.object({ id: camdenId, contentHash: z.string().regex(/^[a-f0-9]{64}$/),
  importedAt: text, data: camdenDataSchema });
export function validateCamdenSnapshot(value: unknown) {
  const report = camdenSnapshotSchema.parse(value), checked = prepareCamdenData(report.data);
  if (report.id !== checked.id || report.contentHash !== checked.contentHash) throw new Error("Camden snapshot integrity mismatch.");
  return report;
}
export const camdenTableSql = `CREATE TABLE IF NOT EXISTS camden_source_snapshots (
  id text PRIMARY KEY, content_hash text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), data jsonb NOT NULL)`;
export async function saveCamdenSnapshot(db: Pool, value: unknown) {
  const prepared = prepareCamdenData(value);
  await db.query(camdenTableSql);
  await db.query("INSERT INTO camden_source_snapshots(id,content_hash,data) VALUES ($1,$2,$3) ON CONFLICT (content_hash) DO NOTHING",
    [prepared.id, prepared.contentHash, prepared.data]);
  return prepared;
}
export async function loadCamdenSnapshot(db: Pool, id?: string) {
  if (id) camdenId.parse(id);
  const rows = await db.query(id
    ? "SELECT id,content_hash,created_at,data FROM camden_source_snapshots WHERE id=$1"
    : "SELECT id,content_hash,created_at,data FROM camden_source_snapshots ORDER BY created_at DESC,id DESC LIMIT 1", id ? [id] : []);
  const row = rows.rows[0];
  if (!row) return null;
  return validateCamdenSnapshot({ id: row.id, contentHash: row.content_hash, importedAt: new Date(row.created_at).toISOString(), data: row.data });
}
