import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { embed } from "./embeddings.js";
import { clauses } from "./store.js";

const config = parseEnv(await readFile("api.env", "utf8"));
Object.assign(process.env, { MODEL_ENDPOINT: config.MODEL_ENDPOINT, MODEL_API_KEY: config.MODEL_API_KEY });
const result = await embed(clauses.map(clause => clause.text));
const script = `
import {readFileSync} from "node:fs";
import pg from "pg";
const data=JSON.parse(readFileSync(0,"utf8"));
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
await db.connect();
try {
 await db.query("BEGIN");
 await db.query("ALTER TABLE clauses ADD COLUMN IF NOT EXISTS semantic_embedding vector(1024)");
 await db.query("ALTER TABLE clauses ADD COLUMN IF NOT EXISTS embedding_model text");
 for (let i=0;i<data.ids.length;i++) {
   await db.query("UPDATE clauses SET semantic_embedding=$1::vector, embedding_model=$2 WHERE id=$3",
     [JSON.stringify(data.vectors[i]),data.model,data.ids[i]]);
 }
 await db.query("COMMIT");
} catch(e) {await db.query("ROLLBACK");throw e} finally {await db.end()}
`;
execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--input-type=module", "-e", script],
  { input: JSON.stringify({ ...result, ids: clauses.map(clause => clause.id) }), timeout: 30000, stdio: ["pipe", "pipe", "pipe"] });
await writeFile("embedding-index-result.json", JSON.stringify({
  model: result.model, documents: clauses.length, dimensions: 1024, tokens: result.tokens,
  estimatedUSD: result.tokens * 0.01 / 1e6, dataset: "synthetic demo contracts",
  scope: "Real provider embeddings persisted to pgvector; retrieval quality requires a larger labeled corpus."
}, null, 2));
console.log("Indexed three contract clauses using 1024-dimensional provider embeddings.");
