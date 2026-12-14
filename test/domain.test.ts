import { expect, test } from "vitest";
import { assess } from "../src/domain.js";
import { fixtures } from "../src/store.js";

test("late approval, missing evidence, and quantity discrepancies are distinct", () => {
  expect(assess(fixtures[0], "pre_shipment_approval").label).toBe("Potential exception");
  expect(assess(fixtures[2], "pre_shipment_approval").label).toBe("Insufficient evidence");
  expect(assess(fixtures[3], "unknown").reason).toMatch(/quantity/);
});
test("the historical agreement permits a documented request", () => {
  expect(assess(fixtures[1], "written_request").label).toBe("Supported");
});
