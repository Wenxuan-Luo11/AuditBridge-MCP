import { expect, test } from "@playwright/test";

test("review rejects unauthorized callers and deduplicates concurrent decisions", async ({ request }) => {
  const response = await request.post("/api/cases/AB-106/runs", { data: { mode: "fixture" } });
  expect(response.status()).toBe(201);
  const { id } = await response.json();
  const endpoint = `/api/runs/${id}/review`;
  const evidence = await (await request.get(`/api/runs/${id}/export`)).json();
  const data = { decision: "Request evidence", reason: "Purchasing approval is missing.",
    acknowledgedFindings: evidence.evidence.findings.map((finding: { code: string }) => finding.code) };
  expect((await request.post(endpoint, { data })).status()).toBe(403);
  const headers = { authorization: "Bearer local-demo-reviewer" };
  const incomplete = await request.post(endpoint, { headers, data: { ...data, acknowledgedFindings: [] } });
  expect(incomplete.status()).toBe(409);
  const replies = await Promise.all([
    request.post(endpoint, { data, headers }),
    request.post(endpoint, { data, headers })
  ]);
  expect(replies.map(reply => reply.status())).toEqual([200, 200]);
  const conflicting = await request.post(endpoint, {
    headers, data: { ...data, decision: "Dismiss finding", reason: "Different decision" }
  });
  expect(conflicting.status()).toBe(409);
  const pack = await (await request.get(`/api/runs/${id}/export`)).json();
  expect(pack.review.decision).toBe("Request evidence");
  expect(pack.audit_events.filter((event: { action: string }) => event.action === "review recorded")).toHaveLength(1);
});
