import { getDocument, OPS, Util } from "pdfjs-dist/legacy/build/pdf.mjs";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execute = promisify(execFile);
export type ExtractionOptions = { mode?: "native" | "auto" | "ocr"; pages?: number[] };
export type ExtractedPage = {
  number: number; lines: string[]; method: "native" | "ocr";
  reviewRequired: boolean; warnings: string[];
  width?: number; height?: number;
  words?: { text: string; confidence: number | null; left: number; top: number; width: number; height: number }[];
};

export function suspiciousText(lines: string[]) {
  const text = lines.join(" ");
  const words = text.match(/[A-Za-z]+/g) ?? [];
  const mixed = words.filter(word => /[a-z][A-Z]/.test(word)).length;
  return text.trim().length < 40 || mixed >= 3;
}

function hasLargeRaster(operators: { fnArray: number[]; argsArray: unknown[][] }, pageArea: number) {
  let matrix = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  for (let index = 0; index < operators.fnArray.length; index++) {
    const operation = operators.fnArray[index];
    const args = operators.argsArray[index];
    if (operation === OPS.save || operation === OPS.paintFormXObjectBegin) {
      stack.push(matrix.slice());
      if (operation === OPS.paintFormXObjectBegin && Array.isArray(args[0]))
        matrix = Util.transform(matrix, args[0]);
    } else if (operation === OPS.restore || operation === OPS.paintFormXObjectEnd) {
      matrix = stack.pop() ?? [1, 0, 0, 1, 0, 0];
    } else if (operation === OPS.transform) {
      matrix = Util.transform(matrix, args as number[]);
    } else if (operation === OPS.paintImageXObject || operation === OPS.paintInlineImageXObject) {
      // PDF images paint a unit square in the current transform. Pixel dimensions
      // alone would mistake a high-resolution logo for a page-sized scan.
      const paintedArea = Math.abs(matrix[0] * matrix[3] - matrix[1] * matrix[2]);
      if (paintedArea >= pageArea * 0.5) return true;
    }
  }
  return false;
}

export function ocrReviewStatus(words: { confidence: number }[]) {
  const mean = words.length ? words.reduce((sum, word) => sum + word.confidence, 0) / words.length : 0;
  const uncertain = words.filter(word => word.confidence < 60).length;
  const warnings: string[] = [];
  if (mean < 85) warnings.push("OCR confidence is low. Review the rendered page.");
  if (uncertain) warnings.push(`${uncertain} OCR word(s) have low confidence. Inspect their source regions, including amounts and rates.`);
  return { reviewRequired: warnings.length > 0, warnings };
}

async function ocrPage(pdf: string, pageNumber: number, directory: string): Promise<ExtractedPage> {
  const prefix = join(directory, `page-${pageNumber}`);
  await execute("pdftoppm", ["-f", String(pageNumber), "-l", String(pageNumber), "-singlefile", "-cropbox", "-r", "300", "-png", pdf, prefix],
    { timeout: 60000, maxBuffer: 1024 * 1024 });
  const { stdout } = await execute("tesseract", [prefix + ".png", "stdout", "-l", "eng", "--psm", "3", "tsv"],
    { timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  const words = stdout.split("\n").slice(1).map(row => row.split("\t"))
    .filter(row => row.length >= 12 && row[11].trim() && Number(row[10]) >= 0)
    .map(row => ({ text: row.slice(11).join("\t").trim(), confidence: Number(row[10]),
      left: Number(row[6]), top: Number(row[7]), width: Number(row[8]), height: Number(row[9]) }));
  const png = await readFile(prefix + ".png");
  return { number: pageNumber, lines: [words.map(word => word.text).join(" ")], method: "ocr",
    width: png.readUInt32BE(16), height: png.readUInt32BE(20),
    ...ocrReviewStatus(words),
    words };
}

export async function extractPages(bytes: Uint8Array, options: ExtractionOptions = {}) {
  const task = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true });
  const document = await task.promise;
  try {
    const pages: ExtractedPage[] = [];
    const numbers = options.pages ?? Array.from({ length: document.numPages }, (_, index) => index + 1);
    if (new Set(numbers).size !== numbers.length || numbers.some(number => !Number.isInteger(number) || number < 1 || number > document.numPages))
      throw new Error("Requested PDF pages are invalid or duplicated.");
    for (const number of numbers) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      const lines = content.items.filter((item): item is typeof item & { str: string } => "str" in item).map(item => item.str);
      const unitViewport = page.getViewport({ scale: 1 });
      const raster = hasLargeRaster(await page.getOperatorList(), unitViewport.width * unitViewport.height);
      const warnings = suspiciousText(lines) ? ["The PDF text layer is empty or has suspicious character mappings."] : [];
      if (raster) warnings.push("A large raster image may contain source text absent from the selectable layer. Review OCR and any overlaid annotations against the original page.");
      const viewport = page.getViewport({ scale: 300 / 72 });
      const words = content.items.flatMap(item => {
        if (!("str" in item) || !item.str.trim()) return [];
        const transform = Util.transform(viewport.transform, item.transform);
        // Unsupported rotated/vertical text receives no invented horizontal rectangle.
        if (Math.abs(transform[1]) > 0.01 || Math.abs(transform[2]) > 0.01) return [];
        const height = Math.hypot(transform[2], transform[3]);
        const ascent = content.styles[item.fontName]?.ascent ?? 0.8;
        return [{ text: item.str, confidence: null, left: transform[4], top: transform[5] - height * ascent,
          width: item.width * viewport.scale, height }];
      });
      pages.push({
        number,
        width: viewport.width, height: viewport.height, words,
        lines, method: "native", reviewRequired: warnings.length > 0, warnings
      });
    }
    const targets = pages.filter(page => options.mode === "ocr" || ((options.mode ?? "auto") === "auto" && page.reviewRequired));
    if (targets.length) {
      const directory = await mkdtemp(join(tmpdir(), "auditbridge-ocr-"));
      try {
        const pdf = join(directory, "source.pdf");
        await writeFile(pdf, bytes);
        for (const target of targets) {
          try {
            const recovered = await ocrPage(pdf, target.number, directory);
            const rasterWarnings = target.warnings.filter(warning => warning.startsWith("A large raster image"));
            recovered.warnings.push(...rasterWarnings);
            recovered.reviewRequired ||= rasterWarnings.length > 0;
            pages[pages.indexOf(target)] = recovered;
          }
          catch {
            target.reviewRequired = true;
            target.warnings.push("OCR recovery failed or OCR tools are unavailable. Review the source page.");
          }
        }
      } finally { await rm(directory, { recursive: true, force: true }); }
    }
    return pages;
  } finally { await task.destroy(); }
}
