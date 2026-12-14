import { expect, test } from "vitest";
import { assessAll } from "../src/domain.js";
import { fixtures } from "../src/store.js";

test("quantity, unit price, arithmetic and contract issues are all retained", () => {
  const findings = assessAll({ ...fixtures[0], invoiceQuantity: 11, receivedQuantity: 8,
    invoiceUnitCents: 5001, invoiceLineCents: 100000 }, "pre_shipment_approval");
  expect(findings.map(finding => finding.code)).toEqual(["quantity", "unit_price", "line_total", "contract"]);
});
