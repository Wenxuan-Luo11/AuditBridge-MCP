import { assess } from "./domain.js";
import { clauses, fixtures } from "./store.js";
import { classify, type Mode } from "./workflow.js";
import { writeFile } from "node:fs/promises";

const expected = new Map([
  ["AB-104", "Potential exception"], ["AB-105", "Supported"], ["AB-106", "Insufficient evidence"],
  ["AB-107", "Potential exception"], ["AB-108", "Potential exception"],
  ["AB-109", "Supported"], ["AB-110", "Potential exception"], ["AB-111", "Potential exception"],
  ["AB-112", "Insufficient evidence"], ["AB-113", "Insufficient evidence"]
]);
const mode: Mode = process.argv.includes("--live") ? "live" : "fixture";
const reports = [];
for (const variant of ["rules", mode] as const) {
  const rows = [];
  for (const record of fixtures) {
    const start = performance.now();
    const clause = clauses.filter(item => item.effective <= record.shipment.slice(0, 10)).at(-1);
    const result = assess(record, clause ? await classify(clause, variant) : "unknown");
    rows.push({ id: record.id, expected: expected.get(record.id), actual: result.label,
      passed: result.label === expected.get(record.id), milliseconds: Math.round(performance.now() - start) });
  }
  const report = { mode: variant, correct: rows.filter(row => row.passed).length, total: rows.length, rows };
  reports.push(report);
  console.log(JSON.stringify(report, null, 2));
  if (variant !== "rules" && rows.some(row => !row.passed)) process.exitCode = 1;
}
const outputFlag = process.argv.indexOf("--output");
if (outputFlag >= 0) {
  const path = process.argv[outputFlag + 1];
  if (!path) throw new Error("--output requires a file path");
  await writeFile(path, JSON.stringify({
    generatedAt: new Date().toISOString(), node: process.version, dataset: "ten-seeded-demo-cases-v2",
    interpretation: "Fixture results measure deterministic workflow behavior. Live model accuracy requires held-out cases.",
    reports
  }, null, 2));
}
