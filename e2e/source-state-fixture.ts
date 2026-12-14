import Fastify from "fastify";
import type { Pool } from "pg";
import { registerCamdenRoutes } from "../src/camden-routes.js";
import { registerRealReconciliationRoutes } from "../src/real-reconciliation-routes.js";
import type { RealWorkflow } from "../src/real-workflow.js";

  const app = Fastify();
  registerRealReconciliationRoutes(app, {query: async () => ({rows:[]})} as unknown as Pool, {} as RealWorkflow);
  const unavailable = process.argv[3] === "503";
  registerCamdenRoutes(app, async () => { if(unavailable) throw new Error("offline"); return null; });
  try {
    const response = await app.inject(process.argv[2]);
    process.stdout.write(JSON.stringify({statusCode:response.statusCode,body:response.body}));
  } finally { await app.close(); }
