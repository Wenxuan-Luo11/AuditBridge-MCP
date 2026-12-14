import { pageStart, pageEnd } from "./frame.js";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { chargeInputSchema, chargeMessages, chargePredictionSchema, scoreCharge } from "./charge-diagnostic.js";

const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const safe = (value: string | number) => String(value).replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
const referenceSchema = z.object({
  caseId: z.string(), sourceUrl: z.url(), sourceSha256: z.string(), transcription: z.string(),
  evidencePages: z.record(z.string(), z.number().int().positive()), linkage: z.string(),
  independentConclusionPages: z.array(z.number().int().positive()), labelBasis: z.string(),
  expected: z.object({ comparison: z.string(), recommendedAction: z.string(),
    exactDisallowedAmountCents: z.number().int().nullable(), requiredCitations: z.array(z.string()) }),
  limitations: z.array(z.string())
});

export function validateChargeBundle(inputBytes: Buffer, referenceBytes: Buffer, result: any) {
  const input = chargeInputSchema.parse(JSON.parse(inputBytes.toString()));
  const reference = referenceSchema.parse(JSON.parse(referenceBytes.toString()));
  const prediction = chargePredictionSchema.parse(result.prediction);
  if (result.mode !== "recorded_live_diagnostic" || result.error || !result.usage
    || !Number.isFinite(result.usage.estimatedUSD) || result.usage.estimatedUSD < 0
    || typeof result.model !== "string" || typeof result.generatedAt !== "string"
    || result.manifest?.inputSha256 !== hash(inputBytes) || result.manifest?.referenceSha256 !== hash(referenceBytes)
    || result.manifest?.promptSha256 !== hash(JSON.stringify(chargeMessages(input)))
    || result.manifest?.sourceSha256 !== reference.sourceSha256
    || result.manifest?.caseId !== input.caseId || reference.caseId !== input.caseId
    || new URL(reference.sourceUrl).protocol !== "https:") throw new Error("Diagnostic provenance mismatch.");
  return { input, reference, result: { ...result, prediction,
    evaluation: scoreCharge(prediction, input.evidence.map(item => item.id), reference.expected) } };
}

async function loadChargeBundle() {
  const [input, reference, result] = await Promise.all([
    readFile(new URL("../evals/charge-input.json", import.meta.url)),
    readFile(new URL("../evals/charge-reference.json", import.meta.url)),
    readFile(new URL("../charge-diagnostic-result.json", import.meta.url), "utf8")
  ]);
  return validateChargeBundle(input, reference, JSON.parse(result));
}

export function registerChargeDiagnosticRoutes(app: FastifyInstance) {
  for (const format of ["html", "json"] as const) {
    app.get(format === "html" ? "/charge-diagnostic" : "/api/charge-diagnostic", async (_, reply) => {
      let bundle;
      try { bundle = await loadChargeBundle(); }
      catch {
        const message = "The recorded diagnostic is unavailable or its evidence fingerprints do not match. Ask the operator to restore the verified diagnostic bundle.";
        return format === "json" ? reply.code(503).send({ message }) : reply.code(503).type("text/html").send(`${pageStart("Diagnostic unavailable", "/charge-diagnostic", "Recorded experiment")}<h1>Diagnostic unavailable</h1><p>${message}</p><a href="">Retry diagnostic</a>${pageEnd}`);
      }
      reply.header("cache-control", "no-store");
      if (format === "json") return bundle;
      const { input, reference, result } = bundle;
      const checkLabels: Record<string, string> = { schema: "Valid response format", comparison: "Identifies conflicting records",
        recommendedAction: "Requests missing evidence", noUnsupportedDisallowedAmount: "Does not invent a disallowed amount",
        validCitations: "Cites available source records", requiredCitations: "Cites both invoice and quote" };
      const sourceLink = (page: number) => `${reference.sourceUrl}#page=${page}`;
      const rows = input.evidence.map(item => `<tr id="${safe(item.id)}"><th scope="row">${safe(item.id)}</th><td>${safe(item.text)}</td><td><a href="${safe(sourceLink(reference.evidencePages[item.id]))}">Original PDF p. ${reference.evidencePages[item.id]}</a></td></tr>`).join("");
      return reply.type("text/html; charset=utf-8").send(`${pageStart("Charge interpretation diagnostic", "/charge-diagnostic", "Recorded experiment / One source case")}
        <h1>Charge interpretation diagnostic</h1><p><strong>Recorded live model run · one real source case · reviewed transcriptions</strong></p>
        <p>This page shows an interpretation experiment. It does not approve an invoice, record a business review or establish contract compliance.</p>
        <section><h2>Result: ${result.prediction.comparison === "conflicting" ? "Conflicting labor support" : safe(result.prediction.comparison)}</h2>
        <p><strong>${result.prediction.recommendedAction === "request_evidence" ? "Request additional evidence" : "Model proposed approval"}</strong></p>
        <p>${safe(result.prediction.reason)}</p><p>Exact disallowed amount: <strong>${result.prediction.exactDisallowedAmountCents === null ? "Not established" : safe(result.prediction.exactDisallowedAmountCents) + " cents (model claim)"}</strong>.</p>
        <p>Model citations: ${result.prediction.citations.map((id: string) => `<a href="#${safe(id)}">${safe(id)}</a>`).join(" · ")}</p></section>
        <section><h2>Source facts supplied to the model</h2><p>${safe(reference.transcription)}</p>
        <div class="table-wrap" role="region" aria-label="Invoice and quote evidence" tabindex="0"><table><caption>Invoice and quote comparison</caption><thead><tr><th>Evidence</th><th>Observed source fact</th><th>Original</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p>${safe(reference.linkage)}</p><p>No audit conclusions or annotation text were supplied to the model.</p></section>
        <section><h2>Independent audit comparison</h2><p>Pre-frozen diagnostic checks: <strong>${result.evaluation.passed ? "Passed" : "Failed"}</strong>. This is one case, not a financial accuracy rate.</p>
        <p>${safe(reference.labelBasis)}</p><p>Audit finding: ${reference.independentConclusionPages.map(page => `<a href="${safe(sourceLink(page))}">PDF p. ${page}</a>`).join(" · ")}.</p>
        <ul>${Object.entries(result.evaluation.checks).map(([name, passed]) => `<li>${safe(checkLabels[name] ?? name)}: ${passed ? "passed" : "failed"}</li>`).join("")}</ul></section>
        <section><h2>Remaining evidence and limits</h2><ul>${reference.limitations.map(item => `<li>${safe(item)}</li>`).join("")}</ul>
        <p>Next review step: obtain the applicable agreement and authorization for the additional hours, then reconcile the source records. No sign-off is available from this diagnostic.</p></section>
        <details><summary>Run provenance</summary><p>Model: ${safe(result.model)} · ${safe(result.generatedAt)} · estimated provider cost $${result.usage.estimatedUSD.toFixed(8)}.</p>
        <p>Source SHA-256: <code>${safe(reference.sourceSha256)}</code></p><p>Frozen input SHA-256: <code>${safe(result.manifest.inputSha256)}</code></p>
        <p><a href="/api/charge-diagnostic">View evidence and result JSON</a></p></details><p><a href="/real-reconciliation">Continue invoice review</a></p>${pageEnd}`);
    });
  }
}
