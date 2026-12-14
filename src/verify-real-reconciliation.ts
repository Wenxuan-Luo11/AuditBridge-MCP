import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { extractPages } from "./documents.js";
import { extractMFDAInvoices, extractMFDAPayments, reconcileInvoice } from "./real-reconciliation.js";

const [invoicePath, ledgerPath] = process.argv.slice(2);
if (!invoicePath || !ledgerPath) throw new Error("Provide original January and February 2025 MFDA board packets.");
const invoiceBytes = await readFile(invoicePath), ledgerBytes = await readFile(ledgerPath);
const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const invoicePages = await extractPages(invoiceBytes, { mode: "native" });
const ledgerPages = await extractPages(ledgerBytes, { mode: "native" });
if (!invoicePages[0]?.lines.join(" ").includes("January 23, 2025") ||
    !ledgerPages[0]?.lines.join(" ").includes("February 27, 2025")) throw new Error("Unexpected source packet version.");
const invoices = extractMFDAInvoices(invoicePages), postings = extractMFDAPayments(ledgerPages);
if (invoices.length !== 3 || new Set(invoices.map(invoice => invoice.reference)).size !== 3 || postings.length !== 3)
  throw new Error("The selected source population changed. Inspect parser coverage before accepting results.");
const source = {
  invoiceUrl: "https://fmdiversion.gov/wp-content/uploads/2025/01/January-Board-Packet.pdf",
  ledgerUrl: "https://fmdiversion.gov/wp-content/uploads/2025/02/Final-February-Board-Packet.pdf",
  invoiceSha256: digest(invoiceBytes), ledgerSha256: digest(ledgerBytes),
  ledgerPeriod: "2025-01", ledgerReport: "MFDA Summary Of Expenses EXP-2025-01, Report 59",
  ledgerAuthority: "Metro Flood Diversion Authority",
  scope: "Three selected supplier invoices and all postings for their suppliers in this published expense period. Not a complete ERP ledger or a random evaluation sample."
};
const id = randomUUID();
const sql = `import pg from "pg";import {readFileSync} from "node:fs";
const data=JSON.parse(readFileSync(0,"utf8"));const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
try{await db.query("BEGIN");
await db.query("CREATE TABLE IF NOT EXISTS real_payment_postings (source_hash text NOT NULL, check_number text NOT NULL, supplier_key text NOT NULL, facts jsonb NOT NULL, PRIMARY KEY(source_hash,check_number,supplier_key))");
await db.query("CREATE TABLE IF NOT EXISTS real_invoice_reconciliations (id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), report jsonb NOT NULL)");
for(const p of data.postings){await db.query("INSERT INTO real_payment_postings VALUES ($1,$2,$3,$4) ON CONFLICT (source_hash,check_number,supplier_key) DO UPDATE SET facts=EXCLUDED.facts",[data.source.ledgerSha256,p.check,p.supplier.toUpperCase().replace(/[^A-Z0-9]/g,\"\"),p]);}
const result=await db.query("SELECT facts FROM real_payment_postings WHERE source_hash=$1 ORDER BY check_number",[data.source.ledgerSha256]);
await db.query("COMMIT");console.log(JSON.stringify(result.rows.map(r=>r.facts)));
}catch(e){await db.query("ROLLBACK");throw e}finally{await db.end()}`;
execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--input-type=module", "-e", sql],
  { input: JSON.stringify({ source, postings }), encoding: "utf8", timeout: 60000 });
const mcpRead = `import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StreamableHTTPClientTransport} from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {readFileSync} from "node:fs";const sourceHash=readFileSync(0,"utf8").trim();
const client=new Client({name:"auditbridge-real-source-check",version:"0.1.0"});
try{await client.connect(new StreamableHTTPClientTransport(new URL(process.env.MCP_URL),{requestInit:{headers:{authorization:"Bearer "+process.env.INTERNAL_KEY}}}));
const r=await client.callTool({name:"get_real_payment_postings",arguments:{sourceHash}});
if(r.isError||!r.structuredContent||!Array.isArray(r.structuredContent.postings))throw new Error("MCP payment read failed.");
console.log(JSON.stringify(r.structuredContent.postings));}finally{await client.close()}`;
const persisted = JSON.parse(execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--input-type=module", "-e", mcpRead],
  { input: source.ledgerSha256, encoding: "utf8", timeout: 60000 }));
const checks = invoices.map(invoice => reconcileInvoice(invoice, persisted));
const report = { id, generatedAt: new Date().toISOString(), source, readPath: "Official MCP SDK → get_real_payment_postings → PostgreSQL", importedPostings: persisted.length,
  invoices: checks, checksWithUniqueSupplierCandidate: checks.filter(check => check.candidates.length === 1).length,
  unresolvedLinkage: checks.filter(check => check.candidates.length !== 1).length,
  signedOff: false, disclosure: "Original supplier documents and a separately authored actual payment report, imported into SQL. No shared invoice reference is published in the ledger. Candidate matches require human confirmation. No synthetic source rows or paid model calls were used." };
const save = `import pg from "pg";import {readFileSync} from "node:fs";const r=JSON.parse(readFileSync(0,"utf8"));
const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();try{await db.query("BEGIN");await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[r.source.invoiceSha256]);await db.query("INSERT INTO real_invoice_reconciliations(id,report) VALUES ($1,$2)",[r.id,r]);await db.query("COMMIT");console.log("Saved real reconciliation snapshot.")}catch(e){await db.query("ROLLBACK");throw e}finally{await db.end()}`;
execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--input-type=module", "-e", save],
  { input: JSON.stringify(report), encoding: "utf8", timeout: 60000 });
await writeFile("real-invoice-reconciliation-result.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
