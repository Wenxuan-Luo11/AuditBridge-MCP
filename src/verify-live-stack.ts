import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";

const config = parseEnv(await readFile("api.env", "utf8"));
const payload = Object.fromEntries(["MODEL_ENDPOINT", "MODEL_NAME", "MODEL_API_KEY"].map(name => [name, config[name]]));
// Credentials travel over stdin into the local container, never in command arguments or logs.
execFileSync("docker", ["compose", "cp", "src/model.ts", "app:/app/src/model.ts"], { stdio: "pipe" });
for (const name of ["embeddings.ts", "workflow.ts", "store.ts"]) {
  execFileSync("docker", ["compose", "cp", `src/${name}`, `app:/app/src/${name}`], { stdio: "pipe" });
}
execFileSync("docker", ["compose", "cp", "src/tools.ts", "tools:/app/src/tools.ts"], { stdio: "pipe" });
execFileSync("docker", ["compose", "restart", "tools"], { stdio: "pipe" });
execFileSync("docker", ["compose", "up", "-d", "--wait"], { stdio: "pipe" });
const script = `
import {readFileSync} from "node:fs";
Object.assign(process.env,JSON.parse(readFileSync(0,"utf8")));
const {makeWorkflow}=await import("./src/workflow.ts");
const {randomUUID}=await import("node:crypto");
const id=randomUUID();
const workflow=await makeWorkflow();
const result=await workflow.run(id,"AB-108","live");
console.log(JSON.stringify({threadId:id,evidence:result.evidence}));
process.exit(0);
`;
const raw = execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--import", "tsx",
  "--input-type=module", "-e", script], { input: JSON.stringify(payload), encoding: "utf8", timeout: 60000 });
const result = JSON.parse(raw.trim().split("\n").at(-1)!);
await writeFile("live-stack-result.json", JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
if (result.evidence.finding.label !== "Potential exception" || !result.evidence.modelResult?.usage) process.exitCode = 1;
