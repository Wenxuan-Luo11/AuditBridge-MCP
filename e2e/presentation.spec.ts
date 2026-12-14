import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";

test("workspace navigation and source tables fit narrow and wide screens", async ({ page }, info) => {
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:width === 390 ? 844 : 960});
    for (const path of ["/portfolio","/","/real-reconciliation","/camden","/charge-diagnostic","/evaluation"]) {
      await page.goto(path);
      await expect(page.getByRole("navigation", {name:"Workspace"}).locator('[aria-current="page"]')).toHaveAttribute("href",path);
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link",{name:"Skip to content"})).toBeFocused();
      await page.keyboard.press("Enter");
      if (path === "/") await expect(page.getByRole("button",{name:"Run analysis"})).toBeEnabled();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({path:info.outputPath((path.slice(1) || "synthetic")+"-"+width+".png")});
    }
  }
});

test("source availability states preserve navigation and recovery guidance", async ({ page }, info) => {
    for (const [path, status, title] of [
      ["/real-reconciliation",404,"No original invoice reconciliation is available yet."],
      ["/camden",404,"No reviewed Camden source snapshot has been imported."],
      ["/camden",503,"Source unavailable"]
    ] as const) {
      const result = JSON.parse(execFileSync(process.execPath, ["--import","tsx","e2e/source-state-fixture.ts",path,String(status)], {encoding:"utf8"}));
      expect(result.statusCode).toBe(status);
      await page.route(url => url.pathname === path, route => route.fulfill({status, contentType:"text/html", body:result.body}), {times:1});
      await page.goto(path);
      await expect(page.getByRole("heading",{name:title})).toBeVisible();
      await expect(page.getByRole("link",{name:"Portfolio overview"})).toBeVisible();
      await page.screenshot({path:info.outputPath(path.slice(1)+"-"+status+".png")});
    }
});

test("failed synthetic analysis history shows its recorded error", async ({page},info) => {
  await page.route("**/api/cases/AB-104/runs", route => route.fulfill({json:[{id:"fixture-failed",mode:"fixture",status:"failed",error:"Source unavailable during this test run."}]}));
  await page.goto("/");
  await expect(page.getByRole("alert")).toHaveText("Source unavailable during this test run.");
  await expect(page.getByRole("button",{name:"Run analysis"})).toBeEnabled();
  await page.screenshot({path:info.outputPath("injected-failure.png")});
});

