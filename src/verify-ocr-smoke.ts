import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { PDFDocument } from "pdf-lib";
import { extractPages } from "./documents.js";
import { makePdf } from "./store.js";

const directory = await mkdtemp(join(tmpdir(), "auditbridge-ocr-test-"));
try {
  const phrase = "Purchasing approval is required before shipment.";
  await writeFile(join(directory, "text.pdf"), await makePdf([phrase]));
  await promisify(execFile)("pdftoppm", ["-singlefile", "-r", "300", "-png",
    join(directory, "text.pdf"), join(directory, "raster")], { timeout: 60000 });
  const scanned = await PDFDocument.create();
  scanned.addPage([612, 792]).drawText("Unselected cover page");
  const image = await scanned.embedPng(await readFile(join(directory, "raster.png")));
  scanned.addPage([612, 792]).drawImage(image, { x: 0, y: 0, width: 612, height: 792 });
  const pages = await extractPages(await scanned.save(), { pages: [2] });
  assert.equal(pages.length, 1);
  assert.equal(pages[0].number, 2);
  assert.equal(pages[0].method, "ocr");
  assert.ok(pages[0].lines.join(" ").includes(phrase));
  assert.ok(pages[0].words?.some(word => word.text === "Purchasing"));
  console.log("PASS: automatic OCR recovers text and word coordinates from an image-only PDF.");
} finally { await rm(directory, { recursive: true, force: true }); }
