import { expect, test } from "vitest";
import Fastify from "fastify";
import { assessCamdenCase, prepareCamdenData, validateCamdenSnapshot } from "../src/camden.js";
import { registerCamdenRoutes } from "../src/camden-routes.js";
const data = {version:1,scope:"Synthetic test only",corpus:{documents:1,pages:3,ocrPages:0},cases:[{
 id:"synthetic",documentId:"123",supplier:"Synthetic Supplier",invoiceReference:"A",invoiceAmount:"100.00",invoiceIssueDate:"2020-01-01",invoicePage:2,payerPages:[1],payerReference:"check X",payerDate:"2020-01-05",payerRowDate:"2019-12-31",payerInvoiceReference:"A",payerLineAmount:"100.00",grossPayment:"150.00",scope:"County finance",reviewNotes:"Synthetic distinct issuer pages",otherPayerRows:[{invoiceReference:"B",amount:"50.00"}],sourceUrl:"https://www.co.camden.ga.us/DocumentCenter/View/123/synthetic",sourceSha256:"a".repeat(64),sourcePageCount:3,reviewMethod:"Synthetic test reviewer"
}],probe:{model:"synthetic",providerCalls:0,inputTokens:0,outputTokens:0,estimatedUSD:0,sourceResultSha256:"b".repeat(64),labelSource:"Synthetic",groups:[{id:"synthetic",evidence:[{id:"payer",text:"Amount 100"}],answers:[{id:"Q1",question:"Whole check?",expected:"no",predicted:"yes",explanation:"Deliberate failed diagnostic",citations:[{evidenceId:"payer",quote:"Amount 100"}],requiredEvidenceIds:["payer"],exactCitations:true,requiredEvidence:true,passed:false}]}]}};
const snapshot=()=>({...prepareCamdenData(data),importedAt:"2026-12-14T00:00:00Z"});
test("compares invoice to allocation, retains gross and scope",()=>{
 const c=assessCamdenCase(data.cases[0]); expect(c.checks).toMatchObject({allocatedAmountMatches:true,allocationSumMatchesGross:true,consolidatedPayment:true,dateFieldsDiffer:true}); expect(c.scope).toBe("County finance"); expect(c.automaticSignOff).toBe(false);
 expect(assessCamdenCase({...data.cases[0],payerLineAmount:"150.00"}).checks.allocatedAmountMatches).toBe(false);
});
test("rejects overlapping source pages and document mismatch",()=>{
 expect(()=>assessCamdenCase({...data.cases[0],invoicePage:1})).toThrow();
 expect(()=>assessCamdenCase({...data.cases[0],documentId:"124"})).toThrow();
});
test("detects tampering and rejects changing a failed score",()=>{
 const s=snapshot(); expect(validateCamdenSnapshot(s).id).toBe(s.id);
 const changed=structuredClone(s); changed.data.cases[0].scope="Spaceport"; expect(()=>validateCamdenSnapshot(changed)).toThrow(/integrity/);
 const forged=structuredClone(data); forged.probe.groups[0].answers[0].passed=true; expect(()=>prepareCamdenData(forged)).toThrow(/score/);
});
test("read-only route renders allocations and exports identical snapshot",async()=>{
 const app=Fastify(); registerCamdenRoutes(app,async()=>snapshot());
 try { const html=await app.inject("/camden"); expect(html.statusCode).toBe(200); expect(html.body).toContain("Consolidated payment"); expect(html.body).toContain("$150.00"); expect(html.body).toContain("$100.00"); expect(html.body).not.toContain("<form");
 const json=await app.inject("/api/camden"); expect(json.json().contentHash).toBe(snapshot().contentHash);
 expect((await app.inject({method:"POST",url:"/api/camden"})).statusCode).toBe(404);
 } finally {await app.close();}
});
test("empty and unavailable service states are visible",async()=>{
 for(const unavailable of [false,true]){const app=Fastify(); registerCamdenRoutes(app,async()=>{if(unavailable)throw new Error("secret");return null;});try{const r=await app.inject("/camden");expect(r.statusCode).toBe(unavailable?503:404);expect(r.body).not.toContain("secret");if(!unavailable)expect(r.body).toContain("/portfolio");}finally{await app.close();}}
});
