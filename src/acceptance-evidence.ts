/** Metadata checks support source review; they cannot prove that a publisher is truthful. */
export type AcceptanceEvidence = {
  invoice: { kind: "original_invoice" | "payment_report" | "synthetic"; sha256: string; sourceUrl: string };
  ledger: { origin: "independent_system" | "invoice_transcription" | "generated" | "unknown";
    sha256: string; sourceUrl: string; granularity: "transaction" | "aggregate" };
  linkage?: { invoiceReference: string; ledgerReference: string; explanation: string; reviewedBy: string };
  bundledEvidenceReview?: { invoiceIssuer: string; ledgerIssuer: string; invoicePages: number[]; ledgerPages: number[];
    containerPageCount: number; explanation: string; reviewedBy: string };
};

export function checkAcceptanceEvidence(evidence: AcceptanceEvidence) {
  const issues: string[] = [];
  const hash = /^[a-f0-9]{64}$/i;
  const source = (value: string) => {
    try { return new URL(value).protocol === "https:"; } catch { return false; }
  };
  if (evidence.invoice.kind !== "original_invoice") issues.push("An original supplier invoice is required.");
  if (evidence.ledger.origin !== "independent_system") issues.push("The ledger must originate independently of invoice extraction.");
  if (evidence.ledger.granularity !== "transaction") issues.push("Aggregate spend cannot establish same-transaction linkage.");
  if (![evidence.invoice.sha256, evidence.ledger.sha256].every(value => hash.test(value)))
    issues.push("Both original source files need SHA-256 hashes.");
  if (![evidence.invoice.sourceUrl, evidence.ledger.sourceUrl].every(source))
    issues.push("Both original source locations need HTTPS references.");
  if (evidence.invoice.sha256.toLowerCase() === evidence.ledger.sha256.toLowerCase()) {
    const review = evidence.bundledEvidenceReview;
    const issuer = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
    const pages = (values: number[]) => values.length > 0 && new Set(values).size === values.length
      && values.every(value => Number.isInteger(value) && value > 0 && value <= review!.containerPageCount);
    const sameContainer = () => {
      try {
        const invoice = new URL(evidence.invoice.sourceUrl), ledger = new URL(evidence.ledger.sourceUrl);
        invoice.hash = ""; ledger.hash = "";
        return invoice.href === ledger.href;
      } catch { return false; }
    };
    const reviewed = review && [review.invoiceIssuer, review.ledgerIssuer, review.explanation, review.reviewedBy]
      .every(value => value.trim().length > 0) && issuer(review.invoiceIssuer).length > 0
      && issuer(review.ledgerIssuer).length > 0 && issuer(review.invoiceIssuer) !== issuer(review.ledgerIssuer)
      && Number.isInteger(review.containerPageCount) && review.containerPageCount > 0
      && pages(review.invoicePages) && pages(review.ledgerPages)
      && !review.invoicePages.some(page => review.ledgerPages.includes(page)) && sameContainer();
    if (!reviewed) issues.push("A shared publication file requires reviewed distinct issuers and disjoint original page ranges.");
  }
  const linkage = evidence.linkage;
  if (!linkage || ![linkage.invoiceReference, linkage.ledgerReference, linkage.explanation, linkage.reviewedBy]
    .every(value => value.trim().length > 0))
    issues.push("A reviewed same-transaction linkage is required.");
  return { eligibleForBusinessAcceptance: issues.length === 0, issues };
}
