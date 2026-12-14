import pg, { type Pool } from "pg";
import { Annotation, Command, END, START, StateGraph, interrupt } from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { z } from "zod";
import { reconcileInvoice, type PaymentPosting } from "./real-reconciliation.js";
import { applicableRealReview, ReviewConflict, type RealReport } from "./real-review.js";

export const realThreadId = (snapshot: string, reference: string) => `real:${snapshot}:${Buffer.from(reference).toString("base64url")}`;
const postingSchema = z.object({ supplier: z.string(), date: z.string(), check: z.string(), amountCents: z.number().int(),
  project: z.string(), page: z.number().int(), invoiceReference: z.string().nullable() });
export function candidateFingerprint(postings: PaymentPosting[]) {
  return JSON.stringify(postings.map(p => JSON.stringify([p.supplier, p.date, p.check, p.amountCents,
    p.project, p.page, p.invoiceReference])).sort());
}

export async function makeRealWorkflow(db: Pool) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  const saver = PostgresSaver.fromConnString(process.env.DATABASE_URL);
  await saver.setup();
  // Session locks must not occupy the same pool that graph nodes need for their queries.
  const locks = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
  const validate = async (snapshot: string, reference: string) => {
      const report = (await db.query("SELECT report FROM real_invoice_reconciliations WHERE id=$1", [snapshot])).rows[0]?.report as RealReport | undefined;
      const item = report?.invoices.find(item => item.invoice.reference === reference);
      if (!report || !item) throw new ReviewConflict("Original invoice snapshot is unavailable.");
      const client = new Client({ name: "auditbridge-real-workflow", version: "0.1.0" });
      try {
        await client.connect(new StreamableHTTPClientTransport(new URL(process.env.MCP_URL ?? "http://127.0.0.1:3001/mcp"),
          { requestInit: { headers: { authorization: `Bearer ${process.env.INTERNAL_KEY}` }, signal: AbortSignal.timeout(15000) } }));
        const result = await client.callTool({ name: "get_real_payment_postings", arguments: { sourceHash: report.source.ledgerSha256 } });
        if (result.isError) throw new Error("The MCP source read failed.");
        const { postings } = z.object({ postings: z.array(postingSchema) }).parse(result.structuredContent);
        const analysis = reconcileInvoice(item.invoice, postings);
        if (candidateFingerprint(analysis.candidates) !== candidateFingerprint(item.candidates))
          throw new ReviewConflict("Source postings no longer agree with this snapshot. Import and review a new evidence version.");
        return { analysis, phase: "awaiting review" };
      } finally { await client.close(); }
  };
  const State = Annotation.Root({ snapshot: Annotation<string>(), reference: Annotation<string>(),
    analysis: Annotation<ReturnType<typeof reconcileInvoice>>(), phase: Annotation<string>() });
  const committedReview = async (snapshot: string, reference: string) => {
    const report = (await db.query("SELECT report FROM real_invoice_reconciliations WHERE id=$1", [snapshot])).rows[0]?.report as RealReport | undefined;
    return report ? applicableRealReview(db, report, reference) : undefined;
  };
  const graph = new StateGraph(State)
    .addNode("read_evidence", state => validate(state.snapshot, state.reference))
    .addNode("human_review", async state => {
      interrupt({ snapshot: state.snapshot, invoice: state.reference, findings: state.analysis.findings });
      const review = await committedReview(state.snapshot, state.reference);
      if (!review) throw new Error("A committed reviewer decision is required to resume.");
      return { phase: review.decision === "Sign off invoice" ? "signed off" : "evidence requested" };
    })
    .addEdge(START, "read_evidence").addEdge("read_evidence", "human_review").addEdge("human_review", END)
    .compile({ checkpointer: saver });
  const config = (snapshot: string, reference: string) => ({ configurable: { thread_id: realThreadId(snapshot, reference) } });
  const status = async (snapshot: string, reference: string) => {
    const state = await graph.getState(config(snapshot, reference));
    return { threadId: realThreadId(snapshot, reference), phase: state.values.phase ?? "not started", next: state.next };
  };
  const synchronize = async (snapshot: string, reference: string) => {
    const lock = await locks.connect();
    const thread = realThreadId(snapshot, reference);
    try {
      await lock.query("SELECT pg_advisory_lock(hashtextextended($1,0))", [thread]);
      const configuration = config(snapshot, reference);
      let state = await graph.getState(configuration);
      if (!state.values.analysis) {
        await graph.invoke({ snapshot, reference }, configuration);
        state = await graph.getState(configuration);
      }
      const review = await committedReview(snapshot, reference);
      if (review && state.next.includes("human_review")) {
        await graph.invoke(new Command({ resume: true }), configuration);
      }
      const current = await status(snapshot, reference);
      if (review && ["signed off", "evidence requested"].includes(current.phase))
        await db.query("UPDATE real_invoice_reviews SET workflow_sync_pending=false,workflow_last_error=NULL WHERE snapshot_id=$1 AND invoice_reference=$2", [snapshot, reference]);
      return current;
    } finally { try { await lock.query("SELECT pg_advisory_unlock(hashtextextended($1,0))", [thread]); } finally { lock.release(); } }
  };
  const recover = async () => {
    const pending = (await db.query(`SELECT snapshot_id,invoice_reference FROM real_invoice_reviews
      WHERE workflow_sync_pending AND workflow_retry_after<=now() ORDER BY workflow_retry_after,reviewed_at LIMIT 10`)).rows;
    for (const row of pending) {
      try { await synchronize(row.snapshot_id, row.invoice_reference); }
      catch {
        await db.query(`UPDATE real_invoice_reviews SET workflow_retry_after=now()+interval '1 minute',
          workflow_last_error='Execution synchronization failed. Retry pending.' WHERE snapshot_id=$1 AND invoice_reference=$2`,
        [row.snapshot_id, row.invoice_reference]);
        console.error(JSON.stringify({ event: "real_workflow_recovery_pending", snapshot: row.snapshot_id, invoice: row.invoice_reference }));
      }
    }
  };
  return { synchronize, status, recover, validate };
}
export type RealWorkflow = Awaited<ReturnType<typeof makeRealWorkflow>>;
