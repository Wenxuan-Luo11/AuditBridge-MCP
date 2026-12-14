import { createHash, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { promisify } from "node:util";
import pg from "pg";
import { extractPages } from "./documents.js";
import { evidenceDescriptors, locateDescriptor } from "./evidence-index.js";
import type { RealReport } from "./real-review.js";

const [invoicePath, ledgerPath, snapshotId, output = "/tmp/evidence-index-result.json"] = process.argv.slice(2);
if (!invoicePath || !ledgerPath) throw new Error("Provide original invoice and ledger packet paths.");
const execute = promisify(execFile);
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const directory = await mkdtemp(join(tmpdir(), "auditbridge-regions-"));
try {
  const report = (await db.query(snapshotId ? "SELECT report FROM real_invoice_reconciliations WHERE id=$1"
    : "SELECT report FROM real_invoice_reconciliations ORDER BY created_at DESC,id DESC LIMIT 1", snapshotId ? [snapshotId] : []))
    .rows[0]?.report as RealReport | undefined;
  if (!report) throw new Error("No imported invoice snapshot is available.");
  const invoice = await readFile(invoicePath), ledger = await readFile(ledgerPath);
  if (hash(invoice) !== report.source.invoiceSha256 || hash(ledger) !== report.source.ledgerSha256)
    throw new Error("Original file hashes do not agree with the immutable snapshot. No index was published.");
  const descriptors = evidenceDescriptors(report);
  const invoicePages = await extractPages(invoice, { pages: [...new Set(descriptors.filter(d => d.source === "invoice").map(d => d.page))] });
  const ledgerPages = await extractPages(ledger, { pages: [...new Set(descriptors.filter(d => d.source === "ledger").map(d => d.page))] });
  const id = randomUUID();
  const fields: Record<string, unknown>[] = [];
  const regions: { id: string; reference: string; field: string; metadata: Record<string, unknown>; png: Buffer }[] = [];
  const rasterCache = new Map<string, Buffer>();
  for (const descriptor of descriptors) {
    const page = (descriptor.source === "invoice" ? invoicePages : ledgerPages).find(page => page.number === descriptor.page)!;
    const matches = locateDescriptor(page, descriptor);
    const sourceHash = descriptor.source === "invoice" ? report.source.invoiceSha256 : report.source.ledgerSha256;
    const sourceUrl = descriptor.source === "invoice" ? report.source.invoiceUrl : report.source.ledgerUrl;
    let indexed = 0;
    for (const [ordinal, match] of matches.entries()) {
      if (!page.width || !page.height || match.boxes.some(box => box.left < -1 || box.top < -1 || box.left + box.width > page.width! + 1 || box.top + box.height > page.height! + 1)) continue;
      const top = Math.min(...match.boxes.map(box => box.top));
      const bottom = Math.max(...match.boxes.map(box => box.top + box.height));
      const pad = Math.max(6, Math.floor((bottom - top) / 4));
      const y = Math.max(0, Math.floor(top - pad));
      const width = Math.ceil(page.width), height = Math.min(Math.ceil(page.height) - y, Math.ceil(bottom - y + pad));
      const cacheKey = `${sourceHash}:${page.number}:${y}:${width}:${height}`;
      let png = rasterCache.get(cacheKey);
      if (!png) {
        const prefix = join(directory, randomUUID());
        await execute("pdftoppm", ["-cropbox", "-f", String(page.number), "-l", String(page.number), "-singlefile", "-r", "300",
          "-x", "0", "-y", String(y), "-W", String(width), "-H", String(height), "-png",
          descriptor.source === "invoice" ? invoicePath : ledgerPath, prefix], { timeout: 60000, maxBuffer: 1024 * 1024 });
        png = await readFile(prefix + ".png");
        if (png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("PDF renderer did not produce a PNG.");
        rasterCache.set(cacheKey, png);
      }
      const imageWidth = png.readUInt32BE(16), imageHeight = png.readUInt32BE(20);
      const boxes = match.boxes.map(box => ({ ...box, top: box.top - y }));
      if (boxes.some(box => box.left + box.width > imageWidth + 1 || box.top < -1 || box.top + box.height > imageHeight + 1))
        throw new Error("Source positions do not fit the rendered crop. No index was published.");
      const metadata = { label: descriptor.label, sourceHash, sourceUrl, page: page.number, quote: match.quote,
        matchedQuotes: match.matchedQuotes, ordinal: ordinal + 1, occurrences: matches.length,
        method: page.method, granularity: page.method === "native" ? "native text-run bounds" : "OCR word bounds",
        confidence: match.confidence, reviewRequired: match.reviewRequired, warnings: page.warnings,
        imageWidth, imageHeight, boxes, crop: { left: 0, top: y, width: imageWidth, height: imageHeight, dpi: 300 }, imageSha256: hash(png) };
      regions.push({ id: randomUUID(), reference: descriptor.reference, field: descriptor.field, metadata, png });
      indexed++;
    }
    fields.push({ reference: descriptor.reference, field: descriptor.field, label: descriptor.label, page: descriptor.page,
      sourceHash, sourceUrl, occurrences: indexed, status: indexed ? "located" : "not located — inspect original page" });
  }
  const summary = { id, snapshot: report.id, generatedAt: new Date().toISOString(), renderer: "PDF.js positions + Poppler cropbox at 300 DPI",
    invoiceSha256: report.source.invoiceSha256, ledgerSha256: report.source.ledgerSha256,
    requestedFields: fields.length, locatedFields: fields.filter(field => field.occurrences).length, regionCount: regions.length, fields,
    disclosure: "Source crops and approximate text-run/OCR word bounds are a navigation aid. Repeated matches and OCR uncertainty require visual review; localization does not establish business correctness." };
  await db.query("BEGIN");
  try {
    await db.query("INSERT INTO evidence_index_runs(id,snapshot_id,summary) VALUES ($1,$2,$3)", [id, report.id, summary]);
    for (const region of regions) await db.query("INSERT INTO evidence_regions(id,index_id,invoice_reference,field,metadata,image_png) VALUES ($1,$2,$3,$4,$5,$6)",
      [region.id, id, region.reference, region.field, region.metadata, region.png]);
    await db.query("COMMIT");
  } catch (error) { await db.query("ROLLBACK"); throw error; }
  await writeFile(output, JSON.stringify(summary, null, 2));
  console.log(JSON.stringify({ index: id, fields: fields.length, located: summary.locatedFields, regions: regions.length }));
} finally { await rm(directory, { recursive: true, force: true }); await db.end(); }
