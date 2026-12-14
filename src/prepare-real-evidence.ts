import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
const [invoicePath, ledgerPath, requestedSnapshot] = process.argv.slice(2);
if (!invoicePath || !ledgerPath) throw new Error("Provide original invoice and ledger packet paths.");
const response = await fetch("http://127.0.0.1:3100/api/real-reconciliation");
if (!response.ok) throw new Error("Import an original invoice reconciliation before indexing source regions.");
const snapshot = requestedSnapshot ?? (await response.json()).id;
const prefix = `/tmp/auditbridge-source-${randomUUID()}`;
const invoice = `${prefix}-invoice.pdf`, ledger = `${prefix}-ledger.pdf`, output = `${prefix}-index.json`;
const docker = (args: string[]) => execFileSync("docker", ["compose", ...args], { timeout: 180000, stdio: "inherit" });
try {
  docker(["cp", invoicePath, `app:${invoice}`]);
  docker(["cp", ledgerPath, `app:${ledger}`]);
  docker(["exec", "-T", "app", "node", "--import", "tsx", "src/index-real-evidence.ts", invoice, ledger, snapshot, output]);
  docker(["cp", `app:${output}`, "evidence-index-result.json"]);
  const summary = JSON.parse(await readFile("evidence-index-result.json", "utf8"));
  console.log(JSON.stringify({ index: summary.id, locatedFields: summary.locatedFields, requestedFields: summary.requestedFields, regions: summary.regionCount }));
} finally {
  docker(["exec", "-T", "--user", "root", "app", "node", "--input-type=module", "-e", 'import {rm} from "node:fs/promises";for(const path of process.argv.slice(1))await rm(path,{force:true});', invoice, ledger, output]);
}
