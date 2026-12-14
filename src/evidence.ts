import type { ExtractedPage } from "./documents.js";

const normalize = (text: string) => text.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
export function locateEvidence(pages: ExtractedPage[], quote: string) {
  const exact = normalize(quote);
  const withoutMarker = normalize(quote.replace(/^\s*[a-z]\.[\s]+/i, ""));
  if (!exact) return [];
  return pages.flatMap(page => {
    const text = normalize(page.lines.join(" "));
    const direct = text.includes(exact);
    const bodyMatch = !direct && withoutMarker !== exact && text.includes(withoutMarker);
    if (!direct && !bodyMatch) return [];
    const needle = direct ? exact : withoutMarker;
    let bounds = null;
    if (page.words?.length) {
      const words = page.words.map(word => ({ ...word, normalized: normalize(word.text) }));
      const all = words.map(word => word.normalized).join("");
      const offset = all.indexOf(needle);
      if (offset >= 0) {
        let cursor = 0;
        const selected = words.filter(word => {
          const start = cursor;
          cursor += word.normalized.length;
          return cursor > offset && start < offset + needle.length;
        });
        if (selected.length) {
          const left = Math.min(...selected.map(word => word.left));
          const top = Math.min(...selected.map(word => word.top));
          bounds = { left, top, width: Math.max(...selected.map(word => word.left + word.width)) - left,
            height: Math.max(...selected.map(word => word.top + word.height)) - top, unit: "pixels at 300 DPI" };
        }
      }
    }
    return [{ page: page.number, match: direct ? "normalized exact" : "body without list marker",
      reviewRequired: page.reviewRequired || bodyMatch, bounds }];
  });
}
