import { randomUUID, createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

function database(action: string, value: unknown) {
  const script = `import pg from "pg";import {readFileSync} from "node:fs";
  import {PostgresSaver} from "@langchain/langgraph-checkpoint-postgres";
  const {action,value}=JSON.parse(readFileSync(0,"utf8"));const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
  try{if(action==="insert"){
    await db.query("INSERT INTO real_invoice_reconciliations(id,report) VALUES ($1,$2)",[value.id,value]);
    const postings=new Map(value.invoices.flatMap(item=>item.candidates).map(p=>[p.check,p]));
    for(const p of postings.values())await db.query("INSERT INTO real_payment_postings VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",[value.source.ledgerSha256,p.check,p.supplier.toUpperCase().replace(/[^A-Z0-9]/g,\"\"),p]);
  }
  if(action==="cleanup"){
    const reports=(await db.query("SELECT report FROM real_invoice_reconciliations WHERE id=ANY($1::uuid[])",[value])).rows;
    const saver=PostgresSaver.fromConnString(process.env.DATABASE_URL);
    try{for(const r of reports)for(const item of r.report.invoices)await saver.deleteThread("real:"+r.report.id+":"+Buffer.from(item.invoice.reference).toString("base64url"));}finally{await saver.end()}
    await db.query("DELETE FROM real_payment_postings WHERE source_hash IN (SELECT report->'source'->>'ledgerSha256' FROM real_invoice_reconciliations WHERE id=ANY($1::uuid[])) AND source_hash NOT IN (SELECT report->'source'->>'ledgerSha256' FROM real_invoice_reconciliations WHERE NOT(id=ANY($1::uuid[])))",[value]);
    await db.query("DELETE FROM real_invoice_reviews WHERE snapshot_id=ANY($1::uuid[])",[value]);await db.query("DELETE FROM real_invoice_reconciliations WHERE id=ANY($1::uuid[])",[value]);}
  }finally{await db.end()}`;
  execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--input-type=module", "-e", script],
    { input: JSON.stringify({ action, value }), timeout: 30000 });
}
function saveAtCrashBoundary(report: ReturnType<typeof fixture>) {
  const script = `import {readFileSync} from "node:fs";import pg from "pg";import {saveRealReview} from "./src/real-review.ts";
  const r=JSON.parse(readFileSync(0,"utf8"));const db=new pg.Pool({connectionString:process.env.DATABASE_URL});
  try{await saveRealReview(db,r.id,"TEST-INVOICE-A",{check:"TEST-CHECK-A",decision:"Sign off invoice",reason:"Synthetic commit-before-resume crash boundary.",acknowledgedFindings:["linkage","amount"]});}finally{await db.end()}`;
  execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--import", "tsx", "--input-type=module", "-e", script],
    { input: JSON.stringify(report), timeout: 30000 });
}
function fixture() {
  const id = randomUUID();
  const candidates = ["TEST-CHECK-A", "TEST-CHECK-B"].map((check, index) => ({ supplier: "Synthetic Review Test LLC",
    date: "2025-01-03", check, amountCents: 10000 + index * 10000, project: "TEST", page: 1, invoiceReference: null }));
  return { id, generatedAt: new Date().toISOString(), disclosure: "Synthetic review safety regression. Not original business evidence.",
    source: { invoiceSha256: createHash("sha256").update(id).digest("hex"), ledgerSha256: createHash("sha256").update(id + "ledger").digest("hex"),
      invoiceUrl: "https://example.org/test-invoice.pdf", ledgerUrl: "https://example.org/test-ledger.pdf", scope: "Isolated synthetic safety test" },
    invoices: ["TEST-INVOICE-A", "TEST-INVOICE-B"].map((reference, index) => ({
      invoice: { reference, supplier: "Synthetic Review Test LLC", date: "2025-01-01", dueDate: null,
        amountCents: 10000 + index * 10000, currency: "USD", page: 1 }, candidates,
      findings: [{ code: "linkage", label: "Review required", reason: "Synthetic ambiguous linkage test." }], status: "awaiting linkage review" })) };
}
const headers = { authorization: "Bearer local-demo-reviewer" };
test("real-source review controls persist selected payment and reject unsafe or conflicting retries", async ({ page }) => {
  const report = fixture(), ids = [report.id];
  database("insert", report);
  const path = (reference: string, id = report.id) => `/api/real-reconciliation/${id}/invoices/${reference}/review`;
  const review = { check: "TEST-CHECK-A", decision: "Sign off invoice", reason: "Synthetic browser test linkage reviewed.",
    acknowledgedFindings: ["linkage", "amount"] };
  try {
    expect((await page.request.post(path("TEST-INVOICE-A"), { data: review })).status()).toBe(403);
    expect((await page.request.post(path("TEST-INVOICE-A"), { headers, data: { ...review, acknowledgedFindings: ["linkage"] } })).status()).toBe(409);
    expect((await page.request.post(path("TEST-INVOICE-A"), { headers, data: { ...review, check: "unlisted" } })).status()).toBe(409);
    await page.goto("/real-reconciliation");
    await page.locator('button[data-workflow-reference="TEST-INVOICE-A"]').click();
    await expect(page.locator('[data-workflow-status="TEST-INVOICE-A"]')).toHaveText("Durable workflow: awaiting review");
    const form = page.locator('form[data-reference="TEST-INVOICE-A"]');
    await form.getByLabel("Payment to verify").selectOption("TEST-CHECK-A");
    await expect(form.getByRole("status")).toHaveText("Findings updated. Review and acknowledge each item.");
    await form.getByLabel("Invoice decision").selectOption("Sign off invoice");
    const save = form.getByRole("button", { name: "Save invoice review" });
    await expect(save).toBeDisabled();
    for (const box of await form.getByRole("checkbox").all()) await box.check();
    await form.getByLabel("Review reason").fill(review.reason);
    await form.getByLabel("Reviewer key").fill("local-demo-reviewer");
    await save.click();
    await expect(page.getByText(review.reason, { exact: false })).toBeVisible();
    await page.reload();
    await expect(page.getByText("Selected check: TEST-CHECK-A", { exact: false })).toBeVisible();
    await expect(page.locator('[data-workflow-status="TEST-INVOICE-A"]')).toHaveText("Durable workflow: signed off");
    execFileSync("docker", ["compose", "restart", "app"], { timeout: 30000 });
    await expect.poll(async () => { try { return (await page.request.get("/health")).status(); } catch { return 0; } }, { timeout: 30000 }).toBe(200);
    await page.reload();
    await expect(page.getByText("Selected check: TEST-CHECK-A", { exact: false })).toBeVisible();
    const retries = await Promise.all([1, 2].map(() => page.request.post(path("TEST-INVOICE-A"), { headers, data: review })));
    expect(retries.map(response => response.status())).toEqual([200, 200]);
    expect((await page.request.post(path("TEST-INVOICE-A"), { headers, data: { ...review, reason: "Conflicting change" } })).status()).toBe(409);
    expect((await page.request.post(path("TEST-INVOICE-B"), { headers, data: review })).status()).toBe(409);
    const fresh = { ...report, id: randomUUID(), generatedAt: new Date().toISOString() };
    ids.push(fresh.id); database("insert", fresh);
    const carried = await page.request.post(`/api/real-reconciliation/${fresh.id}/invoices/TEST-INVOICE-A/analyze`);
    expect((await carried.json()).phase).toBe("signed off");
    expect((await page.request.post(path("TEST-INVOICE-A", fresh.id), { headers, data: {
      check: null, decision: "Request evidence", reason: "Synthetic attempt to reopen a signed invoice.", acknowledgedFindings: ["linkage"] } })).status()).toBe(409);
    expect((await page.request.post(path("TEST-INVOICE-B"), { headers, data: { ...review, check: "TEST-CHECK-B" } })).status()).toBe(409);
    // Global allocation also blocks a conflicting claim in a later snapshot.
    expect((await page.request.post(path("TEST-INVOICE-B", fresh.id), { headers, data: review })).status()).toBe(409);
    const reexported = { ...report, id: randomUUID(), source: { ...report.source,
      invoiceSha256: createHash("sha256").update(randomUUID()).digest("hex"),
      ledgerSha256: createHash("sha256").update(randomUUID()).digest("hex") } };
    ids.push(reexported.id); database("insert", reexported);
    // A changed file hash must not make the same original payment allocatable twice.
    expect((await page.request.post(path("TEST-INVOICE-B", reexported.id), { headers, data: review })).status()).toBe(409);
    const pending = { check: null, decision: "Request evidence", reason: "Synthetic missing shared invoice reference.", acknowledgedFindings: ["linkage"] };
    expect((await page.request.post(path("TEST-INVOICE-B", fresh.id), { headers, data: pending })).status()).toBe(200);
    database("cleanup", [reexported.id]); ids.pop();
    const exported = await (await page.request.get("/api/real-reconciliation")).json();
    expect(exported.signedOff).toBe(false);
    expect(exported.reviews).toHaveLength(2);
    expect(exported.workflows["TEST-INVOICE-B"].phase).toBe("evidence requested");
    expect(exported.reviews.find((row: { invoice_reference: string }) => row.invoice_reference === "TEST-INVOICE-A").selected_check).toBe("TEST-CHECK-A");
    const originalExport = await (await page.request.get(`/api/real-reconciliation/${report.id}/export?format=json`)).json();
    expect(originalExport.id).toBe(report.id);
    expect(originalExport.reviews).toHaveLength(1);
    const reviewedHtml = await (await page.request.get(`/api/real-reconciliation/${report.id}/export?format=html`)).text();
    expect(reviewedHtml).toContain(review.reason);
    expect(reviewedHtml).toContain("Selected check: TEST-CHECK-A");
    expect(reviewedHtml).not.toContain("local-demo-reviewer");
  } finally { database("cleanup", ids); }
});

test("concurrent reviews cannot allocate one payment to two invoices", async ({ request, page }) => {
  const report = fixture(); database("insert", report);
  try {
    const body = { check: "TEST-CHECK-A", decision: "Sign off invoice", reason: "Synthetic concurrency test.", acknowledgedFindings: ["linkage", "amount"] };
    const results = await Promise.all(report.invoices.map(item => request.post(
      `/api/real-reconciliation/${report.id}/invoices/${item.invoice.reference}/review`, { headers, data: body })));
    expect(results.map(response => response.status()).sort()).toEqual([200, 409]);
    const remaining = report.invoices[results.findIndex(response => response.status() === 409)].invoice.reference;
    expect((await request.post(`/api/real-reconciliation/${report.id}/invoices/${remaining}/review`, {
      headers, data: { ...body, check: "TEST-CHECK-B", reason: "Synthetic remaining payment reviewed, including any amount difference." }
    })).status()).toBe(200);
    expect((await (await request.get("/api/real-reconciliation")).json()).signedOff).toBe(true);
    await page.goto("/real-reconciliation");
    await expect(page.getByText("Every invoice in this snapshot has a recorded sign-off.", { exact: false })).toBeVisible();
    await expect(page.locator("form[data-snapshot]")).toHaveCount(0);
  } finally { database("cleanup", [report.id]); }
});

test("restart recovers a committed review whose graph resume never ran", async ({ page }) => {
  const report = fixture(); database("insert", report);
  try {
    const path = `/api/real-reconciliation/${report.id}/invoices/TEST-INVOICE-A/analyze`;
    expect((await (await page.request.post(path)).json()).phase).toBe("awaiting review");
    saveAtCrashBoundary(report);
    execFileSync("docker", ["compose", "restart", "app"], { timeout: 30000 });
    await expect.poll(async () => { try { return (await page.request.get("/health")).status(); } catch { return 0; } }, { timeout: 30000 }).toBe(200);
    await expect.poll(async () => {
      const current = await (await page.request.get("/api/real-reconciliation")).json();
      return current.workflows["TEST-INVOICE-A"].phase;
    }, { timeout: 30000 }).toBe("signed off");
    const result = await (await page.request.get("/api/real-reconciliation")).json();
    expect(result.reviews).toHaveLength(1);
    expect(result.reviews[0].workflow_sync_pending).toBe(false);
    expect(result.workflows["TEST-INVOICE-A"].phase).toBe("signed off");
    await page.goto("/real-reconciliation");
    await expect(page.locator('[data-workflow-status="TEST-INVOICE-A"]')).toHaveText("Durable workflow: signed off");
  } finally { database("cleanup", [report.id]); }
});

test("concurrent analysis retries do not exhaust the business query pool", async ({ request }) => {
  const report = fixture(); database("insert", report);
  try {
    const responses = await Promise.all(Array.from({ length: 12 }, () => request.post(
      `/api/real-reconciliation/${report.id}/invoices/TEST-INVOICE-A/analyze`, { timeout: 15000 })));
    expect(responses.map(response => response.status())).toEqual(Array(12).fill(200));
    const states = await Promise.all(responses.map(response => response.json()));
    expect(new Set(states.map(state => state.threadId)).size).toBe(1);
    expect(states.every(state => state.phase === "awaiting review")).toBe(true);
  } finally { database("cleanup", [report.id]); }
});

test("MCP evidence mismatch prevents a review from being committed", async ({ request }) => {
  const report = fixture();
  // The explicitly synthetic snapshot deliberately disagrees with its independently seeded posting.
  report.invoices[0].candidates[0].amountCents += 1;
  database("insert", report);
  // Restore a mismatching stored fact without changing the immutable test snapshot.
  const script = `import pg from "pg";const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
    try{await db.query("UPDATE real_payment_postings SET facts=jsonb_set(facts,'{amountCents}','10000') WHERE source_hash=$1 AND check_number='TEST-CHECK-A'",[process.argv[1]])}finally{await db.end()}`;
  execFileSync("docker", ["compose", "exec", "-T", "app", "node", "--input-type=module", "-e", script, report.source.ledgerSha256]);
  try {
    const response = await request.post(`/api/real-reconciliation/${report.id}/invoices/TEST-INVOICE-A/review`, {
      headers, data: { check: "TEST-CHECK-A", decision: "Sign off invoice", reason: "Synthetic stale-source test.", acknowledgedFindings: ["linkage", "amount"] }
    });
    expect(response.status()).toBe(409);
    expect((await (await request.get("/api/real-reconciliation")).json()).reviews).toHaveLength(0);
  } finally { database("cleanup", [report.id]); }
});
