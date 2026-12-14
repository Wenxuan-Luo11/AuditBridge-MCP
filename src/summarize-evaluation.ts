import { readFile, writeFile } from "node:fs/promises";

type Row = { gold: string; predicted: { label: string; evidenceSpans: number[] } | null;
  goldSpans: number[]; correct: boolean; milliseconds: number; error: string | null };
const report = JSON.parse(await readFile("real-evaluation-results.json", "utf8")) as {
  rows: Row[]; model: string; inputTokens: number; outputTokens: number; estimatedUSD: number;
};
const classes = ["Entailment", "Contradiction", "NotMentioned"];
const confusion = Object.fromEntries(classes.map(label => [
  label, Object.fromEntries([...classes, "Error"].map(predicted => [predicted, 0]))
]));
for (const row of report.rows) confusion[row.gold][row.predicted?.label ?? "Error"]++;
const scores = classes.map(label => {
  const tp = report.rows.filter(row => row.gold === label && row.predicted?.label === label).length;
  const predicted = report.rows.filter(row => row.predicted?.label === label).length;
  const gold = report.rows.filter(row => row.gold === label).length;
  const precision = predicted ? tp / predicted : 0;
  const recall = gold ? tp / gold : 0;
  return { label, support: gold, precision, recall, f1: precision + recall ? 2 * precision * recall / (precision + recall) : 0 };
});
const latency = report.rows.map(row => row.milliseconds).sort((a, b) => a - b);
const eligible = report.rows.filter(row => row.goldSpans.length > 0);
const evidence = eligible.map(row => {
  const predicted = new Set(row.predicted?.evidenceSpans ?? []);
  const gold = new Set(row.goldSpans);
  const intersection = [...predicted].filter(index => gold.has(index)).length;
  return { precision: predicted.size ? intersection / predicted.size : 0,
    recall: intersection / gold.size };
});
const summary = {
  model: report.model, samples: report.rows.length,
  accuracy: report.rows.filter(row => row.correct).length / report.rows.length,
  majorityBaselineAccuracy: Math.max(...scores.map(score => score.support)) / report.rows.length,
  macroF1: scores.reduce((sum, score) => sum + score.f1, 0) / scores.length,
  classScores: scores, confusion,
  meanLatencyMs: latency.reduce((sum, value) => sum + value, 0) / latency.length,
  descriptiveP95LatencyMs: latency[Math.ceil(latency.length * 0.95) - 1],
  evidenceEligibleCases: evidence.length,
  evidenceMacroPrecision: evidence.reduce((sum, row) => sum + row.precision, 0) / evidence.length,
  evidenceMacroRecall: evidence.reduce((sum, row) => sum + row.recall, 0) / evidence.length,
  inputTokens: report.inputTokens, outputTokens: report.outputTokens, estimatedUSD: report.estimatedUSD,
  scope: "Small balanced external NDA sample, document-text classification. Latency is descriptive and is not a production SLO."
};
await writeFile("real-evaluation-summary.json", JSON.stringify(summary, null, 2));
const ocr = JSON.parse(await readFile("real-pdf-auto-ocr-result.json", "utf8"));
const payments = JSON.parse(await readFile("real-payment-reconciliation-result.json", "utf8"));
const invoices = JSON.parse(await readFile("real-invoice-source-result.json", "utf8"));
await writeFile("evals/real-summary.json", JSON.stringify({
  ...summary, source: "https://stanfordnlp.github.io/contract-nli/",
  license: "CC BY 4.0", dataset: "ContractNLI official test sample",
  extraction: { documentId: 1, pages: 6, matchedHumanSpans: 11, totalHumanSpans: 19,
    ocrExactMatches: ocr.spansLocatedOnOnePage, ocrIncludingReviewCandidates: ocr.spansLocatedIncludingReviewCandidates },
  scannedInvoices: invoices,
  payments: { source: payments.source, originalCSVRows: payments.originalCSVRows, originalPDFPages: payments.originalPDFPages,
    parsedPDFRows: payments.parsedPDFRows, matchedRows: payments.matchedRows,
    unmatchedSQLRows: payments.unmatchedSQLRows, periodCoverage: payments.periodCoverage, scope: payments.scope }
}, null, 2));
console.log(JSON.stringify(summary, null, 2));
