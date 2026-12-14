import { pageStart, pageEnd } from "./frame.js";
export function renderPortfolio() {
  return `${pageStart("Portfolio overview", "/portfolio", "Accounts payable / Evidence portfolio")}<div class="hero"><div><h1>From invoice to recorded review.</h1><p>Inspect original invoices, compare independent payment records and trace the evidence behind a reviewer’s decision.</p><p><a class="primary" href="/real-reconciliation">Start the original invoice walkthrough</a></p></div><aside class="index"><h2>Case library</h2><a href="/real-reconciliation">MFDA · Original invoices</a><a href="/camden">Inspect Camden invoice allocations</a><a href="/charge-diagnostic">Recorded charge interpretation</a><a href="/">Synthetic review workspace</a></aside></div>
<section aria-labelledby="route-title"><h2 id="route-title">A five-minute route through the evidence</h2>
  <ol><li>Open an original invoice and its independently published payment candidates. Inspect the highlighted source fields and unresolved linkage.</li>
  <li>Inspect the review requirements and download the unsigned workpaper. Opening or exporting evidence does not sign off the invoice.</li>
  <li>Open the charge diagnostic: compare the quoted and billed labor, inspect the model's evidence request and the separate audit-reference checks.</li>
  <li>Use the synthetic workspace to explore the complete decision flow; keep synthetic workflow behavior separate from real financial validation.</li></ol></section>
  <div class="cards">
  <article><p class="tag">Original public documents · Deterministic comparison</p><h2>Invoice-to-payment review</h2>
  <p>Three selected MFDA invoices, source-page crops and independently authored payment postings read through SQL and MCP. Review pauses persist across restarts.</p>
  <p>The ledger omits invoice references. A unique supplier candidate still requires human linkage judgment; other candidates remain ambiguous.</p>
  <a href="/real-reconciliation">Inspect original invoices</a></article>
  <article><p class="tag">Recorded live model run · Reviewed source facts</p><h2>Charge interpretation</h2>
  <p>One real invoice/quote case tests conflicting labor support. The model requests evidence and leaves the exact disallowed amount unknown.</p>
  <p>Audit findings are isolated from the input. This is reasoning over reviewed transcriptions, with no approval action or population accuracy claim.</p>
  <a href="/charge-diagnostic">Inspect the charge diagnostic</a></article>
  <article><p class="tag">Clearly labeled synthetic evidence</p><h2>Complete review workflow</h2>
  <p>Explore versioned contract conditions, arithmetic and timing checks, reviewer decisions, history and workpaper export using seeded scenarios.</p>
  <p>This journey demonstrates application behavior. Generated counterpart records do not establish real business accuracy.</p>
  <a href="/">Explore synthetic cases</a></article>
  <article><p class="tag">Separate tasks · Separate measurements</p><h2>Measured evaluations</h2>
  <p>The fixed real NDA sample scored 9/12 with original human labels. Original-PDF extraction and cross-format payment checks are reported separately.</p>
  <p>NDA results, known-target field localization and one selected charge diagnostic cannot be combined into a financial accuracy score.</p>
  <a href="/evaluation">Inspect evaluation evidence</a></article>
  </div>
  <section aria-labelledby="limits-title"><h2 id="limits-title">What is verified, and what remains open</h2>
  <p><strong>Verified locally:</strong> source inspection, typed MCP/SQL reads, persistent human-review interruptions, review safeguards, historical HTML/JSON workpapers and the recorded charge diagnostic.</p>
  <p><strong>Full real business acceptance remains open:</strong> applicable executed fee terms and authorizations, independently verified same-transaction linkage and broader independent financial labels are still needed.</p>
  <p>General uploads, arbitrary invoice layouts, combined or partial payments, final-decision reopening and production tenant isolation are outside the verified MVP. Public CI and public deployment have not been claimed.</p></section>
  <section><h2>Why this implementation</h2><p>Typed tools constrain evidence access. Deterministic checks handle financial comparisons; model judgments retain citations and uncertainty. SQL review records remain authoritative while a persistent workflow waits for a human. Export preserves the evidence revision and review history.</p>
  <p class="muted">The project reuses the official MCP SDK, LangGraph/PostgreSQL checkpoints, React, Fastify, PDF.js, Poppler and Tesseract. Sources and implementation tradeoffs are documented in the repository.</p></section>
  ${pageEnd}`;
}
