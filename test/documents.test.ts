import { expect, test } from "vitest";
import { extractPages } from "../src/documents.js";
import { makePdf } from "../src/store.js";
import { PDFDocument, StandardFonts } from "pdf-lib";

async function rasterWithOverlay(large: boolean) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const pixel = await pdf.embedPng(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=", "base64"));
  page.drawImage(pixel, { x: 20, y: 20, width: large ? 570 : 30, height: large ? 750 : 30 });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  page.drawText("Reviewer annotation with more than forty selectable characters", { x: 30, y: 760, size: 10, font });
  return pdf.save();
}

test("a scan with selectable reviewer annotations cannot pass as complete native text", async () => {
  const [page] = await extractPages(await rasterWithOverlay(true), { mode: "native" });
  expect(page.lines.join(" ").length).toBeGreaterThan(40);
  expect(page.reviewRequired).toBe(true);
  expect(page.warnings.join(" ")).toMatch(/raster|image/i);
});

test("a small raster logo does not invalidate otherwise readable native text", async () => {
  const [page] = await extractPages(await rasterWithOverlay(false), { mode: "native" });
  expect(page.reviewRequired).toBe(false);
});

test("the shared extractor preserves page boundaries and selectable text", async () => {
  const pages = await extractPages(await makePdf(["Original agreement", "Effective amendment"]));
  expect(pages).toHaveLength(2);
  expect(pages[0].number).toBe(1);
  expect(pages[0].lines).toContain("Original agreement");
  expect(pages[1].number).toBe(2);
  expect(pages[1].lines).toContain("Effective amendment");
});
test("malformed PDF data is rejected", async () => {
  await expect(extractPages(new TextEncoder().encode("not a PDF"))).rejects.toThrow();
});
test("selected native pages retain original page identity and 300-DPI text-run coordinates", async () => {
  const bytes = await makePdf(["Cover page", "Invoice total 100.00"]);
  const pages = await extractPages(bytes, { pages: [2], mode: "native" });
  expect(pages).toHaveLength(1);
  expect(pages[0].number).toBe(2);
  const run = pages[0].words?.find(word => word.text === "Invoice total 100.00");
  expect(run?.left).toBeCloseTo(200);
  expect(run?.width).toBeGreaterThan(0);
  expect(run?.confidence).toBeNull();
  expect(pages[0].width).toBeCloseTo(2550);
  await expect(extractPages(bytes, { pages: [3] })).rejects.toThrow();
});
