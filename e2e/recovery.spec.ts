import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });
const sql = (statement: string) => execFileSync("docker", [
  "compose", "exec", "-T", "db", "psql", "-U", "auditbridge", "-d", "auditbridge", "-v", "ON_ERROR_STOP=1", "-c", statement
], { encoding: "utf8" });

test("changed evidence prevents approval of an old run", async ({ request }) => {
  const { id } = await (await request.post("/api/cases/AB-105/runs", { data: { mode: "fixture" } })).json();
  sql("UPDATE cases SET revision=revision+1 WHERE id='AB-105'");
  try {
    const response = await request.post(`/api/runs/${id}/review`, {
      headers: { authorization: "Bearer local-demo-reviewer" },
      data: { decision: "Dismiss finding", reason: "Stale evidence test" }
    });
    expect(response.status()).toBe(409);
    const pack = await (await request.get(`/api/runs/${id}/export`)).json();
    expect(pack.superseded).toBe(true);
    expect(pack.review).toBeNull();
  } finally { sql("UPDATE cases SET revision=revision-1 WHERE id='AB-105'"); }
});

test("a persisted review interruption resumes after application restart", async ({ request }) => {
  const { id } = await (await request.post("/api/cases/AB-108/runs", { data: { mode: "fixture" } })).json();
  execFileSync("docker", ["compose", "restart", "app"], { encoding: "utf8" });
  await expect.poll(async () => {
    try { return (await request.get("/health")).status(); } catch { return 0; }
  }, { timeout: 45000 }).toBe(200);
  const before = await (await request.get(`/api/runs/${id}/export`)).json();
  const response = await request.post(`/api/runs/${id}/review`, {
    headers: { authorization: "Bearer local-demo-reviewer" },
    data: { decision: "Confirm exception", reason: "Approval followed shipment.",
      acknowledgedFindings: before.evidence.findings.map((finding: { code: string }) => finding.code) }
  });
  expect(response.status()).toBe(200);
  const pack = await (await request.get(`/api/runs/${id}/export`)).json();
  expect(pack.status).toBe("reviewed");
  expect(pack.evidence.clause.page).toBe(3);
});
