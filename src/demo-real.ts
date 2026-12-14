import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { z } from "zod";

const manifest = z.array(z.object({ name: z.string().regex(/^[a-z0-9-]+\.pdf$/), url: z.url().startsWith("https://"),
  sha256: z.string().regex(/^[a-f0-9]{64}$/) })).length(2).parse(JSON.parse(await readFile("evals/public-sources.json", "utf8")));
const cache = resolve(".cache/real-sources");
await mkdir(cache, { recursive: true });
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const paths: string[] = [];
for (const source of manifest) {
  const path = resolve(cache, source.name);
  if (!path.startsWith(cache + sep)) throw new Error("Source cache path is outside the configured directory.");
  let bytes: Buffer | undefined;
  try { bytes = await readFile(path); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  if (bytes) {
    if (hash(bytes) !== source.sha256) throw new Error(`Cached source changed: ${source.name}. Preserve it for inspection before replacing it.`);
    console.log(`Verified cached original: ${source.name}`);
  } else {
    if (process.argv.includes("--offline")) throw new Error(`Offline source is missing: ${source.name}`);
    console.log(`Downloading original public source: ${source.name}`);
    const response = await fetch(source.url, { signal: AbortSignal.timeout(300000), headers: { accept: "application/pdf" } });
    if (!response.ok || !response.body) throw new Error(`Original source download failed: HTTP ${response.status}`);
    const chunks: Uint8Array[] = [];
    let size = 0;
    let reported = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 32 * 1024 * 1024) throw new Error("Original source exceeds the download size limit.");
      chunks.push(chunk);
      if (size - reported >= 2 * 1024 * 1024) {
        console.log(`${source.name}: ${(size / 1024 / 1024).toFixed(1)} MiB received`);
        reported = size;
      }
    }
    bytes = Buffer.concat(chunks);
    if (hash(bytes) !== source.sha256) throw new Error(`Publisher content changed: ${source.name}. Review and pin the new version before use.`);
    const temporary = path + ".partial-" + randomUUID();
    try { await writeFile(temporary, bytes); await rename(temporary, path); }
    finally { await rm(temporary, { force: true }); }
  }
  paths.push(path);
}
const run = (command: string, args: string[]) => execFileSync(command, args, { stdio: "inherit", timeout: 240000 });
run("docker", ["compose", "up", "--build", "-d", "--wait"]);
run(process.execPath, ["--import", "tsx", "src/verify-real-reconciliation.ts", ...paths]);
const before = await (await fetch("http://127.0.0.1:3100/api/real-reconciliation")).json();
for (const item of before.invoices) {
  const response = await fetch(`http://127.0.0.1:3100/api/real-reconciliation/${before.id}/invoices/${encodeURIComponent(item.invoice.reference)}/analyze`, { method: "POST" });
  if (!response.ok) throw new Error(await response.text());
}
run(process.execPath, ["--import", "tsx", "src/prepare-real-evidence.ts", ...paths, before.id]);
const after = await (await fetch("http://127.0.0.1:3100/api/real-reconciliation")).json();
assert.equal(after.id, before.id);
assert.equal(after.reviews.length, before.reviews.length, "This demo must not create reviewer decisions.");
assert.equal(after.evidenceIndex.summary.locatedFields, after.evidenceIndex.summary.requestedFields);
const result = { generatedAt: new Date().toISOString(), snapshot: after.id,
  sources: manifest, fields: after.evidenceIndex.summary.locatedFields, regions: after.evidenceIndex.summary.regionCount,
  phases: Object.fromEntries(Object.entries(after.workflows).map(([reference, state]) => [reference, (state as { phase: string }).phase])),
  reviewCount: after.reviews.length, modelCalls: 0, url: "http://127.0.0.1:3100/real-reconciliation",
  disclosure: "Original public sources, separately authored payment records, local indexing and durable analysis. Existing reviews are preserved; no reviewer decision or payment is created by this command." };
await writeFile("real-demo-result.json", JSON.stringify(result, null, 2));
console.log(`Real-source demo is ready: ${result.url}. No paid model calls or new review decisions.`);
