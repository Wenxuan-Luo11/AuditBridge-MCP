import { createServer } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { clauseSchema, recordSchema } from "./domain.js";
import { db, getRecord } from "./store.js";
import { camdenId, camdenSnapshotSchema, loadCamdenSnapshot } from "./camden.js";

const key = process.env.INTERNAL_KEY;
if (!key) throw new Error("INTERNAL_KEY is required");

function tools() {
  const server = new McpServer({ name: "auditbridge-evidence", version: "0.1.0" });
  server.registerTool("get_camden_snapshot", {
    description: "Read an immutable reviewed Camden source snapshot. Includes original allocation rows, not approvals or bank clearing.",
    inputSchema: { snapshotId: camdenId.optional() }, outputSchema: { report: camdenSnapshotSchema.nullable() }
  }, async ({ snapshotId }) => {
    const result = { report: await loadCamdenSnapshot(db, snapshotId) };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  });
  server.registerTool("get_real_payment_postings", {
    description: "Read original public payment postings from one imported source version. No writes or automatic transaction approval.",
    inputSchema: { sourceHash: z.string().regex(/^[a-f0-9]{64}$/i) },
    outputSchema: { postings: z.array(z.object({ supplier: z.string(), date: z.string(), check: z.string(),
      amountCents: z.number().int(), project: z.string(), page: z.number().int(), invoiceReference: z.string().nullable() })) }
  }, async ({ sourceHash }) => {
    const result = { postings: (await db.query(
      "SELECT facts FROM real_payment_postings WHERE source_hash=$1 ORDER BY check_number,supplier_key", [sourceHash.toLowerCase()]
    )).rows.map(row => row.facts) };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  });
  server.registerTool("get_case_records", {
    inputSchema: { id: z.string() }, outputSchema: { record: recordSchema.nullable() }
  }, async ({ id }) => {
    const result = { record: await getRecord(id) };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  });
  server.registerTool("search_contract_clauses", {
    inputSchema: { id: z.string(), method: z.enum(["keyword", "vector"]),
      queryEmbedding: z.array(z.number().finite()).length(1024).optional() },
    outputSchema: { clauses: z.array(clauseSchema) }
  }, async ({ id, method, queryEmbedding }) => {
    const record = await getRecord(id);
    if (queryEmbedding && record) {
      const rows = (await db.query(
        `SELECT id, version, effective::text, page, body AS text FROM clauses
         WHERE effective=(SELECT max(effective) FROM clauses WHERE effective <= $1::date)
         AND semantic_embedding IS NOT NULL AND embedding_model='Qwen/Qwen3-Embedding-0.6B'
         ORDER BY semantic_embedding <=> $2::vector LIMIT 5`,
        [record.shipment, JSON.stringify(queryEmbedding)])).rows;
      const result = { clauses: rows };
      return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
    }
    const result = { clauses: record ? (await db.query(
      `SELECT id, version, effective::text, page, body AS text FROM clauses
       WHERE effective = (SELECT max(effective) FROM clauses WHERE effective <= $1::date)
       ORDER BY CASE WHEN $2 = 'vector' THEN embedding <=> '[1,1,0]'::vector
                     ELSE -ts_rank(to_tsvector('english',body), plainto_tsquery('english','expedited freight')) END LIMIT 5`,
      [record.shipment, method])).rows : [] };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  });
  server.registerTool("get_evidence_reference", {
    inputSchema: { caseId: z.string(), clauseId: z.string() }, outputSchema: { clause: clauseSchema.nullable() }
  }, async ({ caseId, clauseId }) => {
    const record = await getRecord(caseId);
    const row = record ? (await db.query(
      "SELECT id, version, effective::text, page, body AS text FROM clauses WHERE id=$1 AND effective <= $2::date",
      [clauseId, record.shipment])).rows[0] : null;
    const result = { clause: row ?? null };
    return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
  });
  return server;
}

createServer(async (req, res) => {
  if (req.url !== "/mcp") { res.writeHead(404).end(); return; }
  if (req.headers.authorization !== `Bearer ${key}`) { res.writeHead(401).end(); return; }
  const server = tools();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.once("close", () => { void server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(Number(process.env.MCP_PORT ?? 3001), process.env.MCP_HOST ?? "127.0.0.1");
