import { afterEach, expect, test, vi } from "vitest";
import { embed } from "../src/embeddings.js";
afterEach(() => vi.unstubAllEnvs());
function configure() {
  vi.stubEnv("MODEL_ENDPOINT", "https://example.invalid/v1");
  vi.stubEnv("MODEL_API_KEY", "synthetic");
}
test("embedding responses retain input ordering and usage", async () => {
  configure();
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
    data: [{ index: 1, embedding: Array(1024).fill(2) }, { index: 0, embedding: Array(1024).fill(1) }],
    usage: { total_tokens: 9 }
  })));
  const result = await embed(["first", "second"], fetcher);
  expect(result.vectors.map(vector => vector[0])).toEqual([1, 2]);
  expect(result.tokens).toBe(9);
});
test("invalid vector dimensions are rejected", async () => {
  configure();
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
    data: [{ index: 0, embedding: [1, 2, 3] }], usage: { total_tokens: 9 }
  })));
  await expect(embed(["first"], fetcher)).rejects.toThrow();
});
