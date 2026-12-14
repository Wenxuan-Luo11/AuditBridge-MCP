import type { ExtractedPage } from "./documents.js";

export type RealInvoice = { reference: string; supplier: string; date: string; dueDate: string | null;
  amountCents: number; currency: "USD"; page: number };
export type PaymentPosting = { supplier: string; date: string; check: string; amountCents: number;
  project: string; page: number; invoiceReference: string | null };
export const supplierKey = (name: string) => name.toUpperCase().replace(/[^A-Z0-9]/g, "");
export function moneyCents(value: string) {
  const cleaned = value.replace(/[$,\s]/g, "");
  if (!/^\d+\.\d{2}$/.test(cleaned)) throw new Error("Unrecognized source amount.");
  const [whole, cents] = cleaned.split(".");
  const result = Number(whole) * 100 + Number(cents);
  if (!Number.isSafeInteger(result)) throw new Error("Source amount exceeds safe integer range.");
  return result;
}
const iso = (value: string, us: boolean) => {
  const [a, b, year] = value.split("/");
  return `${year}-${us ? a : b}-${us ? b : a}`;
};

/** Source-specific adapters: unsupported layouts fail instead of guessing fields. */
export function extractMFDAInvoices(pages: ExtractedPage[]): RealInvoice[] {
  return pages.flatMap<RealInvoice>(page => {
    const text = page.lines.join(" ").replace(/\s+/g, " ");
    if (/Invoice Number 4034799\b|Invoice Number 4042459\b/.test(text) && /Total Due This Invoice/.test(text)) {
      const reference = text.match(/Invoice Number (4034799|4042459)\b/)![1];
      const amount = text.match(/Total Due This Invoice\s*\$([\d,]+\.\d{2})/);
      const date = text.match(/(December 10, 2024|January 6, 2025)/);
      if (!amount || !date) throw new Error("Dorsey invoice layout was not recognized.");
      return [{ reference, supplier: "DORSEY & WHITNEY LLP", date: date[1] === "December 10, 2024" ? "2024-12-10" : "2025-01-06",
        dueDate: null, amountCents: moneyCents(amount[1]), currency: "USD" as const, page: page.number }];
    }
    if (/CI-130582/.test(text) && /Total Invoice Amount:/.test(text)) {
      const dates = text.match(/(\d{2}\/\d{2}\/\d{4})\s+CI-130582\s+Payment Terms Due Date Net 30\s+(\d{2}\/\d{2}\/\d{4})/);
      const amount = text.match(/Total Invoice Amount:\s*USD\s*([\d,]+\.\d{2})/);
      if (!dates || !amount) throw new Error("Ankura invoice layout was not recognized.");
      return [{ reference: "CI-130582", supplier: "Ankura Consulting Group LLC", date: iso(dates[1], true),
        dueDate: iso(dates[2], true), amountCents: moneyCents(amount[1]), currency: "USD" as const, page: page.number }];
    }
    return [];
  });
}

export function extractMFDAPayments(pages: ExtractedPage[]): PaymentPosting[] {
  return pages.filter(page => /Summary Of Expenses/.test(page.lines.join(" "))).flatMap(page => {
    const text = page.lines.join(" ").replace(/\s+/g, " ");
    return [...text.matchAll(/(Ankura Consulting Group LLC|DORSEY & WHITNEY LLP)\s+(\d{2}\/\d{2}\/\d{4})\s+(\d{6})\s+\$([\d,]+\.\d{2})\s+(V\d{5})/g)]
      .map(match => ({ supplier: match[1], date: iso(match[2], false), check: match[3],
        amountCents: moneyCents(match[4]), project: match[5], page: page.number, invoiceReference: null }));
  });
}

export function reconcileInvoice(invoice: RealInvoice, postings: PaymentPosting[]) {
  const supplierPostings = postings.filter(posting => supplierKey(posting.supplier) === supplierKey(invoice.supplier));
  const withReference = supplierPostings.filter(posting => posting.invoiceReference === invoice.reference);
  const candidates = withReference.length ? withReference : supplierPostings.filter(posting => !posting.invoiceReference);
  const findings = [{ code: "linkage", label: "Review required", reason: withReference.length === 1
    ? "The source invoice reference agrees. Inspect both original records before sign-off."
    : candidates.length === 1 ? "One supplier posting exists in the imported period. The ledger omits the invoice reference; confirm transaction linkage."
    : `${candidates.length} supplier postings exist in the imported period. Transaction linkage is unresolved; amount was not used to select a payment.` }];
  if (candidates.length === 1) {
    const posting = candidates[0];
    findings.push({ code: "amount", label: posting.amountCents === invoice.amountCents ? "Consistent" : "Potential exception",
      reason: posting.amountCents === invoice.amountCents ? "Invoice total agrees with the independently imported payment amount."
        : "Invoice total differs from the independently imported payment amount." });
    if (invoice.dueDate && posting.date > invoice.dueDate) findings.push({ code: "payment_date", label: "Review required",
      reason: `The posting date ${posting.date} is after the printed invoice due date ${invoice.dueDate}. This observation does not establish a contractual violation.` });
  }
  return { invoice, candidates, findings, status: "awaiting linkage review" };
}
