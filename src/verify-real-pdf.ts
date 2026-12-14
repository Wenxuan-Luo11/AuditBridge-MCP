import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { extractPages } from "./documents.js";
import { locateEvidence } from "./evidence.js";

const [pdfPath, datasetPath] = process.argv.slice(2);
if (!pdfPath || !datasetPath) throw new Error("Provide the original PDF and ContractNLI test.json paths.");
const bytes = await readFile(pdfPath);
const dataset = JSON.parse(await readFile(datasetPath, "utf8")) as {
  documents: { id: number; file_name: string; url: string; text: string; spans: [number, number][];
    annotation_sets: { annotations: Record<string, { spans: number[] }> }[] }[];
};
const name = pdfPath.replaceAll("\\", "/").split("/").at(-1)?.trim();
const document = dataset.documents.find(item => item.file_name.trim() === name);
if (!document) throw new Error("The PDF does not match an original dataset filename.");
const pages = await extractPages(bytes, { mode: process.argv.includes("--ocr") ? "ocr" : "auto" });
const annotations = document.annotation_sets[0].annotations;
const indices = [...new Set(Object.values(annotations).flatMap(item => item.spans))];
const evidence = indices.map(index => {
  const [start, end] = document.spans[index];
  const matches = locateEvidence(pages, document.text.slice(start, end));
  return { span: index, matchedPages: matches.filter(match => match.match === "normalized exact").map(match => match.page),
    matches };
});
const report = {
  generatedAt: new Date().toISOString(), documentId: document.id, sourceUrl: document.url,
  pdfSha256: createHash("sha256").update(bytes).digest("hex"),
  pages: pages.map(page => ({ number: page.number, method: page.method, reviewRequired: page.reviewRequired,
    warnings: page.warnings, extractedCharacters: page.lines.join(" ").length })),
  goldEvidenceSpans: evidence.length, spansLocatedOnOnePage: evidence.filter(item => item.matchedPages.length > 0).length,
  spansLocatedIncludingReviewCandidates: evidence.filter(item => item.matches.length > 0).length,
  evidence, method: "Normalized alphanumeric substring matching against original human evidence spans, page by page.",
  limitations: "Cross-page spans and OCR/normalization differences can miss matches. This verifies extraction and provenance, not model reasoning."
};
await writeFile("real-pdf-extraction-result.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
