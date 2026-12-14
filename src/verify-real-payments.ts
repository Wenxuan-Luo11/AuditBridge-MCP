import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import { extractPages } from "./documents.js";

const [csvPath, pdfPath] = process.argv.slice(2);
if (!csvPath || !pdfPath) throw new Error("Provide original council CSV and PDF paths.");
const csv = await readFile(csvPath), pdf = await readFile(pdfPath);
const sourceHash = createHash("sha256").update(csv).digest("hex");
const rows = parse(new TextDecoder("windows-1252").decode(csv), {
  columns: (headers: string[]) => headers.map(header => header.trim()), skip_empty_lines: true, trim: true
}) as Record<string, string>[];
const cents = (amount: string) => {
  const cleaned = amount.replace(/[£,\s]/g, "").replace(/^\((.*)\)$/, "-$1");
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) throw new Error("Unrecognized original monetary value.");
  const negative = cleaned.startsWith("-");
  const [whole, fraction] = cleaned.replace("-", "").split(".");
  return (Number(whole) * 100 + Number((fraction ?? "").padEnd(2, "0"))) * (negative ? -1 : 1);
};
const key = (supplier: string, account: string, date: string, document: string, amount: number, period: string) =>
  JSON.stringify([supplier.normalize("NFKC").replace(/[\u0096\u2010-\u2015\u2212]/g, "-").replace(/\s+/g, " ").trim(),
    account.trim(), date.trim(), document.trim(), amount, period.trim()]);
const ledger = rows.map((row, index) => {
  const amount = cents(row["Invoice Amount (Excluding VAT)"]);
  return { sourceRow: index + 1, rowKey: key(row["Supplier Name"], row["Account Number"], row["Invoice Date"],
    row["Document File Name"], amount, row.Period), amountCents: amount };
});
const pages = await extractPages(pdf, { mode: "native" });
const skippedExamples: { page: number; prefix: string }[] = [];
let skippedRows = 0;
const documentRows = pages.flatMap(page => {
  const text = page.lines.join(" ").replace(/\s+/g, " ");
  return text.split("Cambridge City Council").slice(1).flatMap(row => {
    const identity = row.match(/^\s*(.+?)\s+(?:(\d{1,9})\s+)?(\d{2}\/\d{2}\/\d{4})\s+(\d{5,9})\s+/);
    const money = row.match(/(?:£\s*(-?\(?[\d,]+(?:\.\d{1,2})?\)?)|(-?\(?[\d,]+(?:\.\d{1,2})?\)?)\s*£)\s+(\d{1,2})(?=\s|$)/);
    if (!identity || !money) {
      skippedRows++;
      if (skippedExamples.length < 5) skippedExamples.push({ page: page.number, prefix: row.slice(0, 180) });
      return [];
    }
    return [{ page: page.number, rowKey: key(identity[1], identity[2] ?? "", identity[3], identity[4],
      cents(money[1] ?? money[2]), money[3]) }];
  });
});
const script = `
import pg from "pg";import {readFileSync} from "node:fs";
const data=JSON.parse(readFileSync(0,"utf8"));
const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
try {
 await db.query("BEGIN");
 await db.query("CREATE TABLE IF NOT EXISTS external_payment_ledger (source_hash text NOT NULL, source_row integer NOT NULL, row_key text NOT NULL, amount_cents bigint NOT NULL, PRIMARY KEY(source_hash,source_row))");
 await db.query("INSERT INTO external_payment_ledger SELECT $1,(x->>'sourceRow')::integer,x->>'rowKey',(x->>'amountCents')::bigint FROM jsonb_array_elements($2::jsonb) x ON CONFLICT (source_hash,source_row) DO UPDATE SET row_key=EXCLUDED.row_key, amount_cents=EXCLUDED.amount_cents",[data.sourceHash,JSON.stringify(data.ledger)]);
 const actual=await db.query("SELECT row_key,count(*)::integer AS copies FROM external_payment_ledger WHERE source_hash=$1 GROUP BY row_key",[data.sourceHash]);
 await db.query("COMMIT");console.log(JSON.stringify(actual.rows));
}catch(e){await db.query("ROLLBACK");throw e}finally{await db.end()}
`;
const persisted = JSON.parse(execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--input-type=module", "-e", script],
  { input: JSON.stringify({ sourceHash, ledger }), encoding: "utf8", timeout: 60000 })) as { row_key: string; copies: number }[];
const remaining = new Map(persisted.map(row => [row.row_key, row.copies]));
let matched = 0;
const unmatched: { page: number; rowKey: string }[] = [];
for (const row of documentRows) {
  const count = remaining.get(row.rowKey) ?? 0;
  if (count > 0) { matched++; remaining.set(row.rowKey, count - 1); }
  else unmatched.push(row);
}
const report = {
  source: "https://www.cambridge.gov.uk/invoice-payments-over-500",
  csvSha256: sourceHash, pdfSha256: createHash("sha256").update(pdf).digest("hex"),
  generatedAt: new Date().toISOString(), originalCSVRows: ledger.length, originalPDFPages: pages.length,
  parsedPDFRows: documentRows.length, matchedRows: matched, unmatchedPDFRows: unmatched.length,
  skippedPDFRows: skippedRows, skippedExamples,
  periodCoverage: {
    csv: Object.fromEntries([...new Set(rows.map(row => row.Period))].map(period =>
      [period, rows.filter(row => row.Period === period).length])),
    pdf: Object.fromEntries([...new Set(documentRows.map(row => JSON.parse(row.rowKey)[5]))].map(period =>
      [period, documentRows.filter(row => JSON.parse(row.rowKey)[5] === period).length]))
  },
  unmatchedSQLRows: [...remaining.values()].reduce((sum, count) => sum + count, 0),
  sourceType: "Official invoice-payment report and corresponding original CSV, imported into PostgreSQL.",
  scope: "Real PDF-to-SQL record consistency. These are payment reports, not original supplier invoices, purchase orders, or goods receipts.",
  redistribution: "Original files are retained for internal noncommercial verification with attribution. Check publisher permissions before public redistribution.",
  unmatchedExamples: unmatched.slice(0, 5)
};
await writeFile("real-payment-reconciliation-result.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
