import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { parseEnv } from "node:util";
import { chargeInputSchema, chargeMessages, chargePredictionSchema, scoreCharge } from "./charge-diagnostic.js";

const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const inputBytes = await readFile("evals/charge-input.json");
const referenceBytes = await readFile("evals/charge-reference.json");
const input = chargeInputSchema.parse(JSON.parse(inputBytes.toString()));
const reference = JSON.parse(referenceBytes.toString());
if (reference.caseId !== input.caseId) throw new Error("Reference case mismatch.");
const sourcePath = process.argv[2];
if (!sourcePath || hash(await readFile(sourcePath)) !== reference.sourceSha256)
  throw new Error("Provide the hash-matching original audit packet.");
const messages = chargeMessages(input);
const outputDirectory = resolve(process.argv.find(arg => arg.startsWith("--output-dir="))?.slice("--output-dir=".length) ?? ".");
await mkdir(outputDirectory, { recursive: true });
const resultPath = join(outputDirectory, "charge-diagnostic-result.json");
await readFile(resultPath).then(
  () => { throw new Error("This diagnostic is already recorded. Preserve it; version new input and output artifacts before another run."); },
  (error: NodeJS.ErrnoException) => { if (error.code !== "ENOENT") throw error; }
);
const manifest = {
  caseId: input.caseId, frozenAt: new Date().toISOString(), inputSha256: hash(inputBytes),
  referenceSha256: hash(referenceBytes), promptSha256: hash(JSON.stringify(messages)),
  sourceSha256: reference.sourceSha256,
  scope: "One-case reasoning diagnostic over reviewed source transcriptions; no full business acceptance.",
  priceSource: "https://www.siliconflow.com/pricing", priceCheckedOn: "2026-12-13",
  inputUSDPerMillion: 0.15, outputUSDPerMillion: 0.6,
  runBudgetUSD: 0.01, priorSpendReserveUSD: 0.05, totalAuthorizedUSD: 2.5
};
// Freeze source/input/reference/prompt fingerprints before any inference.
await writeFile(join(outputDirectory, "charge-diagnostic-manifest.json"), JSON.stringify(manifest, null, 2));
if (!process.argv.includes("--live")) {
  console.log(JSON.stringify({ frozen: true, liveCalls: 0, caseId: input.caseId }));
  process.exit(0);
}
const config = parseEnv(await readFile("api.env", "utf8"));
const base = config.MODEL_ENDPOINT?.replace(/\/$/, "");
if (!base || !config.MODEL_API_KEY || config.MODEL_NAME !== "deepseek-ai/DeepSeek-V4.1-Flash-1017")
  throw new Error("Live configuration does not match the priced model.");
const url = base.endsWith("/chat/completions") ? base : base + "/chat/completions";
if (new URL(url).hostname !== "api.siliconflow.com" || new URL(url).protocol !== "https:")
  throw new Error("Unexpected provider endpoint.");
const body = JSON.stringify({ model: config.MODEL_NAME, enable_thinking: false, max_tokens: 600,
  response_format: { type: "json_object" }, messages });
// UTF-8 bytes overestimate input tokens for this bounded English request.
const worstCaseUSD = (Buffer.byteLength(body) * 0.15 + 600 * 0.6) / 1e6;
if (worstCaseUSD > manifest.runBudgetUSD || manifest.priorSpendReserveUSD + worstCaseUSD > 2.5)
  throw new Error("Request exceeds reserved budget.");
let prediction = null, usage = null, error: string | null = null;
const started = performance.now();
try {
  const response = await fetch(url, { method: "POST", signal: AbortSignal.timeout(30000),
    headers: { authorization: `Bearer ${config.MODEL_API_KEY}`, "content-type": "application/json" }, body });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const payload = await response.json() as { usage?: { prompt_tokens: number; completion_tokens: number };
    choices?: { message?: { content?: string } }[] };
  const rawUsage = payload.usage;
  if (!rawUsage || !Number.isInteger(rawUsage.prompt_tokens) || !Number.isInteger(rawUsage.completion_tokens)
    || rawUsage.prompt_tokens < 0 || rawUsage.completion_tokens < 0) throw new Error("Missing valid usage.");
  usage = { inputTokens: rawUsage.prompt_tokens, outputTokens: rawUsage.completion_tokens,
    estimatedUSD: (rawUsage.prompt_tokens * 0.15 + rawUsage.completion_tokens * 0.6) / 1e6 };
  try { prediction = chargePredictionSchema.parse(JSON.parse(payload.choices?.[0]?.message?.content ?? "null")); }
  catch { throw new Error("Invalid model output."); }
} catch (failure) {
  // Persist only sanitized errors; never serialize request headers/config.
  const message = (failure as Error).message;
  error = /^(HTTP \d{3}|Missing valid usage\.|Invalid model output\.)$/.test(message) ? message : "Provider request failed; no automatic retry.";
}
const result = { manifest, mode: "recorded_live_diagnostic", generatedAt: new Date().toISOString(),
  model: config.MODEL_NAME, milliseconds: Math.round(performance.now() - started),
  prediction, usage, error, worstCaseUSD, providerCalls: 1,
  evaluation: scoreCharge(prediction, input.evidence.map(item => item.id), reference.expected),
  eligibleForFullBusinessAcceptance: false };
await writeFile(resultPath, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ passed: result.evaluation.passed, error, usage, providerCalls: 1 }));
if (error) process.exitCode = 1;
