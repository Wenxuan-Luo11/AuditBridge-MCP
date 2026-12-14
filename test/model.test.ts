import { afterEach, expect, test, vi } from "vitest";
import { classifyLive } from "../src/model.js";
const clause = { id: "test", version: "test", effective: "2026-01-01", page: 1,
  text: "Approval before shipment is required." };
afterEach(() => vi.unstubAllEnvs());
function configure() {
  vi.stubEnv("MODEL_ENDPOINT", "https://example.invalid/chat/completions");
  vi.stubEnv("MODEL_NAME", "test-model");
  vi.stubEnv("MODEL_API_KEY", "synthetic-test-key");
}
test("live adapter retains actual usage and exact supporting evidence", async () => {
  configure();
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
    choices: [{ message: { content: JSON.stringify({ condition: "pre_shipment_approval", quote: clause.text }) } }],
    usage: { prompt_tokens: 100, completion_tokens: 25 }
  })));
  const result = await classifyLive(clause, fetcher);
  expect(result.condition).toBe("pre_shipment_approval");
  expect(result.usage).toEqual({ promptTokens: 100, completionTokens: 25 });
  expect(result.quote).toBe(clause.text);
});
test.each(["invalid JSON", JSON.stringify({ condition: "written_request", quote: "invented evidence" })])(
  "unsupported model output becomes insufficient evidence", async content => {
    configure();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content } }]
    })));
    const result = await classifyLive(clause, fetcher);
    expect(result.condition).toBe("unknown");
    expect(result.usage).toBeNull();
  }
);
test("provider failures are surfaced", async () => {
  configure();
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 429 }));
  await expect(classifyLive(clause, fetcher)).rejects.toThrow("live model");
});
