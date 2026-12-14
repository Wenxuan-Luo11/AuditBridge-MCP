import { classifyLive, type ModelResult } from "./model.js";
import { embed } from "./embeddings.js";
import { Annotation, Command, END, START, StateGraph, interrupt } from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { z } from "zod";
import { assess, assessAll, clauseSchema, conditionSchema, recordSchema, ruleCondition, type CaseRecord, type Clause, type Condition, type Finding } from "./domain.js";

export type Mode = "rules" | "fixture" | "live";
export type Evidence = { record: CaseRecord; clause?: Clause; condition: Condition; finding: Finding; findings?: Finding[]; modelResult?: ModelResult;
  retrieval?: { method: string; model?: string; tokens?: number } };


export async function classify(clause: Clause, mode: Mode): Promise<Condition> {
  if (mode === "rules") return ruleCondition(clause);
  if (mode === "fixture") return clause.id === "paraphrase" ? "pre_shipment_approval" : ruleCondition(clause);
  return (await classifyLive(clause)).condition;
}

export async function gather(caseId: string, mode: Mode): Promise<Evidence> {
  const client = new Client({ name: "auditbridge-workflow", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(new URL(process.env.MCP_URL ?? "http://127.0.0.1:3001/mcp"),
    { requestInit: { headers: { authorization: `Bearer ${process.env.INTERNAL_KEY}` } } });
  try {
    await client.connect(transport);
    const records = await client.callTool({ name: "get_case_records", arguments: { id: caseId } });
    const record = z.object({ record: recordSchema }).parse(records.structuredContent).record;
    const queryResult = mode === "live" ? await embed(["Approval requirements for expedited freight charges."]) : undefined;
    const queryEmbedding = queryResult?.vectors[0];
    const candidates = await client.callTool({ name: "search_contract_clauses",
      arguments: { id: caseId, method: mode === "rules" ? "keyword" : "vector", ...(queryEmbedding ? { queryEmbedding } : {}) } });
    const [clause] = z.object({ clauses: z.array(clauseSchema) }).parse(candidates.structuredContent).clauses;
    const modelResult = clause && mode === "live" ? await classifyLive(clause) : undefined;
    const condition = modelResult?.condition ?? (clause ? await classify(clause, mode) : "unknown");
    return { record, clause, condition, finding: assess(record, condition), findings: assessAll(record, condition), modelResult,
      retrieval: queryResult ? { method: "provider embedding", model: queryResult.model, tokens: queryResult.tokens }
        : { method: mode === "rules" ? "keyword" : "seeded fixture vector" } };
  } finally { await client.close(); }
}

export async function makeWorkflow() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required.");
  const saver = PostgresSaver.fromConnString(connectionString);
  await saver.setup();
  const State = Annotation.Root({
    caseId: Annotation<string>(), mode: Annotation<Mode>(), evidence: Annotation<Evidence>()
  });
  const graph = new StateGraph(State)
    .addNode("analyze", async state => ({ evidence: await gather(state.caseId, state.mode) }))
    .addNode("review", () => { interrupt({ action: "review finding" }); return {}; })
    .addEdge(START, "analyze").addEdge("analyze", "review").addEdge("review", END)
    .compile({ checkpointer: saver });
  const configuration = (id: string) => ({ configurable: { thread_id: id } });
  return {
    run: (id: string, caseId: string, mode: Mode) => graph.invoke({ caseId, mode }, configuration(id)),
    resume: async (id: string) => {
      const state = await graph.getState(configuration(id));
      if (state.next.includes("review")) await graph.invoke(new Command({ resume: true }), configuration(id));
    }
  };
}

