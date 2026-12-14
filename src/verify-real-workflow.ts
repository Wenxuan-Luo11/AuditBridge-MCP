import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const base = "http://127.0.0.1:3100";
const read = async () => {
  const response = await fetch(`${base}/api/real-reconciliation`);
  assert.ok(response.ok);
  return response.json();
};
const report = await read();
assert.equal(report.source.invoiceUrl, "https://fmdiversion.gov/wp-content/uploads/2025/01/January-Board-Packet.pdf");
assert.equal(report.reviews.length, 0, "Actual public invoices must remain unsigned in this automated verification.");
assert.deepEqual(report.invoices.map((item: { invoice: { reference: string } }) => item.invoice.reference).sort(),
  ["4034799", "4042459", "CI-130582"]);
if (!process.argv.includes("--verify-only")) {
  for (const item of report.invoices) {
    const response = await fetch(`${base}/api/real-reconciliation/${report.id}/invoices/${encodeURIComponent(item.invoice.reference)}/analyze`, { method: "POST" });
    if (!response.ok) throw new Error(await response.text());
  }
}
const current = await read();
assert.equal(current.id, report.id);
assert.equal(current.reviews.length, 0);
assert.equal(current.signedOff, false);
for (const state of Object.values(current.workflows) as { phase: string; next: string[] }[]) {
  assert.equal(state.phase, "awaiting review");
  assert.deepEqual(state.next, ["human_review"]);
}
await writeFile("real-workflow-result.json", JSON.stringify({ generatedAt: new Date().toISOString(), snapshot: current.id,
  source: current.source, workflows: current.workflows, signedOff: false, actualReviewCount: 0,
  modelCalls: 0, scope: "Actual original-invoice analysis through MCP and LangGraph, persisted at the human-review interrupt. No automated business sign-off." }, null, 2));
console.log("PASS: three original public invoices persist at human review, with zero signed reviews.");
