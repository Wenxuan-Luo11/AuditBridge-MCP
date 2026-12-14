import { z } from "zod";

export const conditionSchema = z.enum(["pre_shipment_approval", "written_request", "unknown"]);
export type Condition = z.infer<typeof conditionSchema>;
export const recordSchema = z.object({
  id: z.string(), revision: z.number().int(), supplier: z.string(), shipment: z.string(),
  approval: z.string().nullable(), requested: z.boolean().nullable(),
  invoiceQuantity: z.number().int(), receivedQuantity: z.number().int(),
  orderedQuantity: z.number().int(), feeCents: z.number().int(), currency: z.literal("EUR"),
  invoiceLineCents: z.number().int(), invoiceUnitCents: z.number().int(), orderUnitCents: z.number().int()
});
export const clauseSchema = z.object({
  id: z.string(), version: z.string(), effective: z.string(), page: z.number().int(), text: z.string()
});
export type CaseRecord = z.infer<typeof recordSchema>;
export type Clause = z.infer<typeof clauseSchema>;
export type Finding = {
  code: string;
  label: "Supported" | "Potential exception" | "Insufficient evidence";
  reason: string;
};

export function assessAll(record: CaseRecord, condition: Condition): Finding[] {
  const findings: Finding[] = [];
  if (record.invoiceQuantity > Math.min(record.receivedQuantity, record.orderedQuantity)) {
    findings.push({ code: "quantity", label: "Potential exception", reason: "Invoiced quantity exceeds the order or receipt." });
  }
  if (record.invoiceUnitCents !== record.orderUnitCents) {
    findings.push({ code: "unit_price", label: "Potential exception", reason: "The invoice unit price differs from the purchase order." });
  }
  if (record.invoiceLineCents !== record.invoiceQuantity * record.invoiceUnitCents + record.feeCents) {
    findings.push({ code: "line_total", label: "Potential exception", reason: "The invoice line total does not equal quantity times price plus freight." });
  }
  let contract: Finding | undefined;
  if (condition === "pre_shipment_approval" && record.approval) {
    const approval = Date.parse(record.approval);
    const shipment = Date.parse(record.shipment);
    if (Number.isFinite(approval) && Number.isFinite(shipment)) {
      contract = approval < shipment
        ? { code: "contract", label: "Supported", reason: "Purchasing approved the fee before shipment." }
        : { code: "contract", label: "Potential exception", reason: "Purchasing did not approve the fee before shipment." };
    }
  }
  if (condition === "written_request" && record.requested === true) {
    contract = { code: "contract", label: "Supported", reason: "The applicable agreement permits the fee with a written request, which is on record." };
  }
  contract ??= { code: "contract", label: "Insufficient evidence", reason: "An applicable condition or the transaction evidence it requires could not be established." };
  if (contract.label !== "Supported" || !findings.length) findings.push(contract);
  return findings;
}

export function assess(record: CaseRecord, condition: Condition): Finding {
  return assessAll(record, condition)[0];
}

export function ruleCondition(clause?: Clause): Condition {
  if (!clause) return "unknown";
  if (/approval before shipment/i.test(clause.text)) return "pre_shipment_approval";
  if (/written request/i.test(clause.text)) return "written_request";
  return "unknown";
}
