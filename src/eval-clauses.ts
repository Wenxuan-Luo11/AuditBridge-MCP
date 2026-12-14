import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import { conditionSchema, ruleCondition } from "./domain.js";
import { classifyLive } from "./model.js";

const cases = z.array(z.object({
  id: z.string(), text: z.string(), expected: conditionSchema, split: z.literal("development")
})).parse(JSON.parse(await readFile(new URL("../evals/clause-cases.json", import.meta.url), "utf8")));
const live = process.argv.includes("--live");
const rows = [];
for (const item of cases) {
  const clause = { id: item.id, text: item.text, version: "evaluation", effective: "2026-01-01", page: 1 };
  const model = live ? await classifyLive(clause) : null;
  const actual = model?.condition ?? ruleCondition(clause);
  rows.push({ ...item, actual, correct: actual === item.expected, model });
}
const report = {
  generatedAt: new Date().toISOString(), mode: live ? "live" : "keyword rules",
  dataset: "hand-authored-development-clauses-v1", correct: rows.filter(row => row.correct).length,
  total: rows.length, rows
};
console.log(JSON.stringify(report, null, 2));
const output = process.argv.indexOf("--output");
if (output >= 0) {
  if (!process.argv[output + 1]) throw new Error("--output requires a path");
  await writeFile(process.argv[output + 1], JSON.stringify(report, null, 2));
}
