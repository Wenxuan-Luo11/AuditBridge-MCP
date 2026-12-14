import type { RealReport } from "./real-review.js";
import { locateFieldRegions, type RegionBox } from "./field-regions.js";
import type { ExtractedPage } from "./documents.js";

export type EvidenceDescriptor = { reference: string; field: string; label: string; source: "invoice" | "ledger";
  page: number; quotes: string[]; rowQuotes?: string[] };
const amount = (cents: number) => `${cents < 0 ? "-" : ""}${Math.trunc(Math.abs(cents) / 100).toLocaleString("en-US")}.${String(Math.abs(cents) % 100).padStart(2, "0")}`;
const dateQuotes = (date: string) => {
  const [year, month, day] = date.split("-");
  return [`${month}/${day}/${year}`, new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(date))];
};
export function evidenceDescriptors(report: RealReport): EvidenceDescriptor[] {
  return report.invoices.flatMap(item => {
    const invoice = item.invoice;
    const base = { reference: invoice.reference, source: "invoice" as const, page: invoice.page };
    const fields: EvidenceDescriptor[] = [
      { ...base, field: "invoice-reference", label: "Invoice reference", quotes: [invoice.reference] },
      { ...base, field: "invoice-total", label: "Invoice total value", quotes: [amount(invoice.amountCents)] },
      { ...base, field: "invoice-date", label: "Invoice date", quotes: dateQuotes(invoice.date) }
    ];
    if (invoice.dueDate) fields.push({ ...base, field: "invoice-due", label: "Printed due date", quotes: dateQuotes(invoice.dueDate) });
    for (const posting of item.candidates) {
      const [year, month, day] = posting.date.split("-");
      fields.push({ reference: invoice.reference, field: `payment-${posting.check}`, label: `Payment row · check ${posting.check}`,
        source: "ledger", page: posting.page, quotes: [posting.check], rowQuotes: [`${day}/${month}/${year}`, amount(posting.amountCents)] });
    }
    return fields;
  });
}
export function locateDescriptor(page: ExtractedPage, descriptor: EvidenceDescriptor) {
  const found = descriptor.quotes.flatMap(quote => locateFieldRegions(page, quote).map(match => ({ ...match, quote })));
  return found.map(match => {
    const boxes: RegionBox[] = [match.bounds];
    const matchedQuotes = [match.quote];
    let reviewRequired = match.reviewRequired;
    for (const quote of descriptor.rowQuotes ?? []) {
      const sameRow = locateFieldRegions(page, quote).filter(extra => Math.abs(
        extra.bounds.top + extra.bounds.height / 2 - match.bounds.top - match.bounds.height / 2
      ) < Math.max(match.bounds.height, extra.bounds.height) * 0.75);
      if (sameRow.length !== 1) { reviewRequired = true; continue; }
      boxes.push(sameRow[0].bounds); matchedQuotes.push(quote);
      reviewRequired ||= sameRow[0].reviewRequired;
    }
    return { ...match, boxes, matchedQuotes, reviewRequired: reviewRequired || found.length > 1 };
  });
}
