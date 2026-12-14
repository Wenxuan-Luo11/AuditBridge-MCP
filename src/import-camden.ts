import { readFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { createHash } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { db } from "./store.js";
import { prepareCamdenData, saveCamdenSnapshot } from "./camden.js";

const [dataFile, originalDirectory] = process.argv.slice(2);
if (!dataFile || !originalDirectory) throw new Error("Provide the reviewed Camden import JSON and original PDF directory.");
try {
  const prepared = prepareCamdenData(JSON.parse(await readFile(dataFile, "utf8")));
  for (const c of prepared.data.cases) {
    const bytes = await readFile(join(resolve(originalDirectory), `${c.documentId}.pdf`));
    if (createHash("sha256").update(bytes).digest("hex") !== c.sourceSha256) throw new Error("Original source hash mismatch.");
    const pdf = await PDFDocument.load(bytes);
    if (pdf.getPageCount() !== c.sourcePageCount) throw new Error("Original page count mismatch.");
  }
  const saved = await saveCamdenSnapshot(db, prepared.data);
  console.log(JSON.stringify({ snapshotId: saved.id, contentHash: saved.contentHash, cases: saved.data.cases.length,
    writes: "Camden immutable source snapshot only; no invoice review or payment allocation." }));
} finally { await db.end(); }
