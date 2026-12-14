import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { checkAcceptanceEvidence } from "./acceptance-evidence.js";
import { extractPages } from "./documents.js";

const [invoicePath, spendPath, outputPath = "real-invoice-source-result.json"] = process.argv.slice(2);
if (!invoicePath || !spendPath) throw new Error("Provide the original SBC invoice attachment and original annual-spend attachment.");
const invoice = await readFile(invoicePath), spend = await readFile(spendPath);
const base = "https://epro.sbcounty.gov/bso/external/bidDetail.sda?docId=FPD126-OFM-6161";
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const pages = await extractPages(invoice);
const eligibility = checkAcceptanceEvidence({
  invoice: { kind: "original_invoice", sha256: sha256(invoice), sourceUrl: base + "&mode=download&downloadFileNbr=360136" },
  ledger: { origin: "unknown", granularity: "aggregate", sha256: sha256(spend),
    sourceUrl: base + "&mode=download&downloadFileNbr=360139" }
});
const result = {
  generatedAt: new Date().toISOString(), sourcePage: base, invoiceSha256: sha256(invoice), spendSha256: sha256(spend),
  ...eligibility,
  disclosure: "Original redacted supplier invoices; transaction identifiers are obscured. The separate annual-spend attachment covers 2024, while these invoices are dated 2025/2026. No same-transaction ledger linkage or business accuracy is established.",
  visualCheck: { page: 2, originalRate: "18.5%", initialOcrRate: "185%",
    implication: "Page-average confidence missed a low-confidence rate. Word-level review now flags it; values are not silently corrected." },
  pages: pages.map(page => ({ page: page.number, method: page.method, reviewRequired: page.reviewRequired,
    warnings: page.warnings, uncertainWordCount: page.words?.filter(word => word.confidence !== null && word.confidence < 60).length ?? 0 }))
};
await writeFile(outputPath, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (pages.length !== 3 || pages.some(page => page.method !== "ocr" || !page.words?.length || !page.reviewRequired))
  throw new Error("The scanned-invoice OCR review regression did not pass. Inspect the original attachments.");
