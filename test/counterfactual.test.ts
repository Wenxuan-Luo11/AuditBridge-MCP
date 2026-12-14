import { expect, test } from "vitest";
import { assess } from "../src/domain.js";
import { fixtures } from "../src/store.js";

test.each([
  ["2026-07-10T11:59:59Z", "Supported"],
  ["2026-07-10T12:00:00Z", "Potential exception"],
  ["2026-07-10T12:00:01Z", "Potential exception"],
  [null, "Insufficient evidence"]
])("approval timestamp %s changes only the timing judgment", (approval, expected) => {
  expect(assess({ ...fixtures[0], approval }, "pre_shipment_approval").label).toBe(expected);
});

test.each([
  { receivedQuantity: 9 },
  { orderedQuantity: 9 },
  { invoiceUnitCents: 5001 },
  { invoiceLineCents: 68001 }
])("one changed transaction fact produces a discrepancy", change => {
  expect(assess({ ...fixtures[0], approval: "2026-07-09T12:00:00Z", ...change },
    "pre_shipment_approval").label).toBe("Potential exception");
});

test("missing contract evidence remains visible even with an approval", () => {
  expect(assess(fixtures[0], "unknown").label).toBe("Insufficient evidence");
});
