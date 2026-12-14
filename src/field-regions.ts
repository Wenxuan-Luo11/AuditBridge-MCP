import type { ExtractedPage } from "./documents.js";
const normalized = (text: string) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const boundary = (char: string | undefined) => !char || !/[\p{L}\p{N}.,/%()+-]/u.test(char);
export type RegionBox = { left: number; top: number; width: number; height: number };

/** Conservative exact text matching: decimal points, signs and separators remain significant. */
export function locateFieldRegions(page: ExtractedPage, quote: string) {
  const needle = normalized(quote);
  if (!needle || !page.words?.length) return [];
  let offset = 0;
  const runs = page.words.filter(word => normalized(word.text)).map(word => {
    const text = normalized(word.text), start = offset;
    offset += text.length + 1;
    return { ...word, text, start, end: offset - 1 };
  });
  const text = runs.map(run => run.text).join(" ");
  const matches: { bounds: RegionBox; reviewRequired: boolean; confidence: number | null }[] = [];
  let from = 0;
  while (from < text.length) {
    const found = text.indexOf(needle, from);
    if (found < 0) break;
    from = found + needle.length;
    if (!boundary(text[found - 1]) || !boundary(text[found + needle.length])) continue;
    if (/^\d[\d,.]*%?$/.test(needle)) {
      const before = text.slice(0, found).trimEnd(), after = text.slice(from).trimStart();
      if (/(?:[-−+(]\s*[$€£]?|[$€£]\s*[-−+(])$/.test(before) || /^[-−)]/.test(after)) continue;
    }
    const selected = runs.filter(run => run.start < from && run.end > found);
    if (!selected.length) continue;
    const left = Math.min(...selected.map(run => run.left)), top = Math.min(...selected.map(run => run.top));
    const bounds = { left, top, width: Math.max(...selected.map(run => run.left + run.width)) - left,
      height: Math.max(...selected.map(run => run.top + run.height)) - top };
    if (!Object.values(bounds).every(Number.isFinite) || bounds.width <= 0 || bounds.height <= 0) continue;
    const confidences = selected.flatMap(run => run.confidence === null ? [] : [run.confidence]);
    const confidence = confidences.length ? Math.min(...confidences) : null;
    matches.push({ bounds, confidence, reviewRequired: page.reviewRequired || (confidence !== null && confidence < 60) });
  }
  return matches;
}
