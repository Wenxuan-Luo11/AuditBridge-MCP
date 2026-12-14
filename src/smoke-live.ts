import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { classifyLive } from "./model.js";

const config = parseEnv(await readFile("api.env", "utf8"));
for (const name of ["MODEL_ENDPOINT", "MODEL_NAME", "MODEL_API_KEY"]) {
  if (config[name]) process.env[name] = config[name];
}
const result = await classifyLive({
  id: "smoke", version: "synthetic smoke", effective: "2026-01-01", page: 1,
  text: "Expedited freight requires purchasing manager approval before shipment."
});
await writeFile("live-smoke-result.json", JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
if (result.condition !== "pre_shipment_approval") process.exitCode = 1;
