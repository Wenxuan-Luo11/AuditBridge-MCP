import { z } from "zod";

export async function embed(texts: string[], fetcher: typeof fetch = fetch) {
  const base = process.env.MODEL_ENDPOINT?.replace(/\/chat\/completions$/, "").replace(/\/$/, "");
  const key = process.env.MODEL_API_KEY;
  if (!base || !key) throw new Error("Embedding provider configuration is missing.");
  const response = await fetcher(base + "/embeddings", {
    method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({ model: "Qwen/Qwen3-Embedding-0.6B", input: texts, encoding_format: "float" })
  });
  if (!response.ok) throw new Error(`Embedding request failed (HTTP ${response.status}).`);
  const result = z.object({
    data: z.array(z.object({ index: z.number().int(), embedding: z.array(z.number().finite()).length(1024) })),
    usage: z.object({ total_tokens: z.number().nonnegative() })
  }).parse(await response.json());
  if (result.data.length !== texts.length) throw new Error("Embedding count mismatch.");
  const sorted = result.data.sort((a, b) => a.index - b.index);
  if (sorted.some((item, index) => item.index !== index)) throw new Error("Embedding indices mismatch.");
  return { vectors: sorted.map(item => item.embedding), tokens: result.usage.total_tokens,
    model: "Qwen/Qwen3-Embedding-0.6B" };
}
