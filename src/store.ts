import { readFile } from "node:fs/promises";
import pg from "pg";
import { PDFDocument } from "pdf-lib";
import { extractPages } from "./documents.js";
import { recordSchema, type CaseRecord } from "./domain.js";

export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const clauses = [
  { id: "original", version: "Master agreement", effective: "2026-01-01", page: 1,
    text: "Expedited freight may be billed when supported by a written request.", vector: "[1,0,0]" },
  { id: "amendment", version: "July amendment", effective: "2026-07-01", page: 2,
    text: "Expedited freight requires purchasing manager approval before shipment.", vector: "[1,1,0]" },
  { id: "paraphrase", version: "September amendment", effective: "2026-09-01", page: 3,
    text: "A purchasing lead must authorize rush carriage prior to dispatch.", vector: "[1,1,0]" }
];
const base: CaseRecord = {
  id: "AB-104", revision: 1, supplier: "Northline Components",
  shipment: "2026-07-10T12:00:00Z", approval: "2026-07-11T09:00:00Z", requested: true,
  invoiceQuantity: 10, orderedQuantity: 10, receivedQuantity: 10, feeCents: 18000,
  invoiceLineCents: 68000, invoiceUnitCents: 5000, orderUnitCents: 5000, currency: "EUR"
};
export const fixtures: CaseRecord[] = [
  base,
  { ...base, id: "AB-105", shipment: "2026-06-10T12:00:00Z" },
  { ...base, id: "AB-106", approval: null },
  { ...base, id: "AB-107", receivedQuantity: 8 },
  { ...base, id: "AB-108", shipment: "2026-09-10T12:00:00Z", approval: "2026-09-11T09:00:00Z" },
  { ...base, id: "AB-109", approval: "2026-07-09T12:00:00Z" },
  { ...base, id: "AB-110", invoiceUnitCents: 5001 },
  { ...base, id: "AB-111", invoiceLineCents: 68001 },
  { ...base, id: "AB-112", shipment: "2025-12-10T12:00:00Z" },
  { ...base, id: "AB-113", shipment: "2026-06-10T12:00:00Z", requested: null }
];

export async function makePdf(lines: string[]) {
  const pdf = await PDFDocument.create();
  for (const [index, line] of lines.entries()) {
    const page = pdf.addPage([612, 792]);
    page.drawText("AuditBridge | Synthetic demo evidence", { x: 48, y: 738, size: 15 });
    page.drawText(line, { x: 48, y: 690, size: 10 });
    page.drawText(String(index + 1), { x: 48, y: 40, size: 10 });
  }
  return pdf.save();
}

export const contractPdf = () => makePdf(clauses.map(clause => clause.text));
export const invoicePdf = (record: CaseRecord) =>
  makePdf([`Invoice ${record.id} | ${record.supplier} | Expedited freight: EUR ${(record.feeCents / 100).toFixed(2)}`]);

export async function seed() {
  await db.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
  const pages = await extractPages(await contractPdf());
    for (const clause of clauses) {
      const excerpt = pages[clause.page - 1]?.lines.find(line => line === clause.text);
      if (!excerpt) throw new Error(`Missing PDF excerpt on page ${clause.page}`);
      await db.query("INSERT INTO clauses (id,version,effective,page,body,embedding) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING",
        [clause.id, clause.version, clause.effective, clause.page, excerpt, clause.vector]);
    }
  for (const record of fixtures) {
    await db.query("INSERT INTO cases VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [record.id, record.revision, record]);
  }
}

export async function getRecord(id: string) {
  const result = await db.query("SELECT facts, revision FROM cases WHERE id=$1", [id]);
  return result.rows[0] ? recordSchema.parse({ ...result.rows[0].facts, revision: result.rows[0].revision }) : null;
}
