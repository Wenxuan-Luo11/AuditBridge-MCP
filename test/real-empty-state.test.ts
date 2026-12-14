import { expect, test } from "vitest";
import Fastify from "fastify";
import type { Pool } from "pg";
import type { RealWorkflow } from "../src/real-workflow.js";
import { registerRealReconciliationRoutes } from "../src/real-reconciliation-routes.js";

test("a clean workspace offers recorded evidence and a return path without fabricating a source case", async () => {
  const app = Fastify();
  registerRealReconciliationRoutes(app, { query: async () => ({ rows: [] }) } as unknown as Pool, {} as RealWorkflow);
  try {
    const response = await app.inject({ method: "GET", url: "/real-reconciliation" });
    expect(response.statusCode).toBe(404);
    expect(response.body).toContain("No original invoice reconciliation is available yet.");
    expect(response.body).toContain('href="/portfolio"');
    expect(response.body).toContain('href="/charge-diagnostic"');
    expect(response.body).not.toContain("Sign off invoice");
  } finally { await app.close(); }
});
