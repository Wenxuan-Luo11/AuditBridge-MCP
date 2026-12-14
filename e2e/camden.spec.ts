import {expect,test} from "@playwright/test";
test("Camden entry discloses source scope, allocations and frozen diagnostic",async({page,request},testInfo)=>{
 await page.goto("/portfolio"); await page.getByRole("link",{name:/Inspect Camden invoice allocations/}).click();
 const api=await request.get("/api/camden");
 if(api.status()===404){await expect(page.getByText(/No reviewed Camden/)).toBeVisible();await expect(page.getByRole("link",{name:/portfolio/i})).toBeVisible();return;}
 expect(api.status()).toBe(200);const report=await api.json();expect(report.data.cases).toHaveLength(5);
 await expect(page.getByRole("heading",{name:"Camden source review",exact:true})).toBeVisible();
 await expect(page.getByRole("heading",{name:"Recorded semantic diagnostic: 10/12 strict checks",exact:true})).toBeVisible();
 const first=page.locator("#capitol-10015");await expect(first.getByText("$7,345.00",{exact:true})).toBeVisible();await expect(first.getByText(/Gross check 10441: \$9,345.00/)).toBeVisible();
 await expect(page.locator("#capitol-10301-scope-control")).toContainText("Finance Department");
 expect(await page.locator("form,button").count()).toBe(0);
 const stable=await request.get(`/api/camden?snapshot=${report.id}`);expect((await stable.json()).contentHash).toBe(report.contentHash);
 const before=await request.get("/api/camden");expect((await before.json()).importedAt).toBe(report.importedAt);
 await page.screenshot({path:testInfo.outputPath("camden-desktop.png")});
 await page.setViewportSize({width:390,height:844});await expect(page.getByRole("heading",{name:"Camden source review",exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:testInfo.outputPath("camden-mobile.png")});
});
