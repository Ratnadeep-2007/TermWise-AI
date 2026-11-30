import { test,expect,type Page } from "@playwright/test";
import axe from "axe-core";

async function setMaximumAdvance(page: Page,value: number) {
  const slider=page.getByLabel("Maximum advance");
  const current=Number(await slider.inputValue());
  const key=current>value? "ArrowLeft":"ArrowRight";
  for(let i=0;i<Math.abs(value-current);i+=1) await slider.press(key);
  await expect(slider).toHaveValue(String(value));
}

test("missing reserve and dates before opening are caught before calculation",async ({ page }) => {
  let calculations=0;
  page.on("request",(request) => {
    if(new URL(request.url()).pathname==="/api/analyze") calculations+=1;
  });
  await page.goto("/");
  await page.getByRole("button",{ name: "Try the supplier example" }).click();
  const reserve=page.getByLabel(/Minimum cash reserve \(INR\)/);
  await reserve.fill("");
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter minimum cash reserve (inr).");
  await expect(reserve).toBeFocused();
  expect(calculations).toBe(0);

  await reserve.fill("20000");
  const operatingDate=page.getByLabel("Cost 3 date",{ exact: true });
  await operatingDate.fill("2026-01-20");
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByRole("alert")).toContainText("Check cost 3 date:");
  await expect(operatingDate).toBeFocused();
  expect(calculations).toBe(0);

  await operatingDate.fill("2027-01-20");
  const cash=page.getByLabel("Opening cash (INR)",{ exact: true });
  await cash.fill("0");
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByText("Below reserve",{ exact: true })).toBeVisible();
  expect(calculations).toBe(1);
  await expect(page.locator(".metrics article").first()).toContainText("1,20,000.00");
  await page.getByRole("button",{ name: "Counteroffer",exact: true }).click();
  await page.getByRole("button",{ name: "Find workable terms",exact: true }).click();
  await expect(page.getByText(/Opening cash .* is already below/)).toBeVisible();
  await page.getByRole("button",{ name: "Deal & inputs",exact: true }).click();
  await expect(cash).toHaveValue("0");
});

async function audit(page: Page) {
  await page.evaluate(axe.source);
  const violations=await page.evaluate(async () => {
    const result=await (
      window as unknown as { axe: typeof import("axe-core"); }
    ).axe.run(document,{
      runOnly: { type: "tag",values: ["wcag2a","wcag2aa","wcag21aa"] },
    });
    return result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.html),
    }));
  });
  expect(violations).toEqual([]);
}
test("supplier intake, extraction, baseline, stress, counteroffer and report",async ({
  page,
}) => {
  const errors: string[]=[];
  page.on("pageerror",(e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading",{
      name: "Can you afford this deal?",
    }),
  ).toBeVisible();
  await audit(page);
  await page.getByRole("button",{ name: "Try the supplier example" }).click();
  await expect(
    page.getByText("Fictional supplier example."),
  ).toBeVisible();
  await page.getByRole("button",{ name: "Extract & review terms" }).click();
  await expect(
    page.getByText("Local rule-based extraction, not semantic AI. Review amounts and dates."),
  ).toBeVisible();
  await audit(page);
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByText("Below reserve",{ exact: true })).toBeVisible();
  await expect(page.getByText("₹60,000.00",{ exact: true })).toBeVisible();
  await audit(page);
  await page.getByRole("button",{ name: "Overview",exact: true }).click();
  await expect(page.getByRole("heading",{ name: "Northline retail order" })).toBeVisible();
  await expect(page.getByText(/Lowest balance follows Production/)).toBeVisible();
  await expect(page.locator(".metrics article").first()).toContainText("40,000.00");
  await audit(page);
  await page.getByRole("button",{ name: "Stress tests",exact: true }).click();
  await expect(
    page.getByRole("heading",{ name: "15-day payment delay",exact: true }),
  ).toBeVisible();
  await expect(page.getByText("-₹90,000.00",{ exact: true })).toBeVisible();
  await audit(page);
  await page.getByLabel("Project expense increase (%)").fill("10");
  await page.getByRole("button",{ name: "Run custom stress test" }).click();
  await expect(
    page.getByRole("heading",{ name: "Custom scenario",exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button",{ name: "Counteroffer",exact: true })
    .click();
  await page
    .getByRole("button",{ name: "Find workable terms",exact: true })
    .click();
  await expect(
    page.getByRole("heading",{ name: "Payment options found" }),
  ).toBeVisible();
  await expect(page.locator(".candidate > strong").first()).toHaveText(
    "30% advance",
  );
  await audit(page);
  await setMaximumAdvance(page,29);
  await page.getByRole("button",{ name: "Find workable terms",exact: true }).click();
  await expect(page.getByRole("heading",{ name: "No option within these limits." })).toBeVisible();
  await setMaximumAdvance(page,67);
  await page.getByLabel("Also protect against").selectOption("stress");
  await page.getByRole("button",{ name: "Find workable terms",exact: true }).click();
  await expect(page.locator(".candidate > strong").first()).toHaveText("67% advance");
  await setMaximumAdvance(page,60);
  await page.getByLabel("Also protect against").selectOption("baseline");
  await page.getByRole("button",{ name: "Find workable terms",exact: true }).click();
  await page.getByRole("button",{ name: "Prepare decision report" }).click();
  await page
    .getByRole("button",{ name: "Generate report",exact: true })
    .click();
  await expect(
    page.getByRole("heading",{ name: "Negotiation draft" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Editable message · nothing is sent automatically"),
  ).toHaveValue(/INR 60,000.00/);
  await audit(page);
  const download=page.waitForEvent("download");
  await page.getByRole("button",{ name: "Download report" }).click();
  expect((await download).suggestedFilename()).toBe(
    "TermWise-Decision-Report.md",
  );
  // Financial edits must invalidate all downstream results and confirmation.
  await page
    .getByRole("button",{ name: "Deal & inputs",exact: true })
    .click();
  await page.getByLabel("Opening cash (INR)",{ exact: true }).fill("90000");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page
    .getByRole("button",{ name: "Report",exact: true })
    .click();
  await expect(
    page.getByRole("heading",{
      name: "Add your deal first",
    }),
  ).toBeVisible();
  expect(errors).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth<=window.innerWidth,
    ),
  ).toBeTruthy();
});

test("upload a document and recover from invalid totals",async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button",{ name: "Try the supplier example" }).click();
  await page
    .locator("input[type=file]")
    .setInputFiles("../sample_data/supplier-contract.pdf");
  await expect(page.getByText("Review extracted terms")).toBeVisible();
  await expect(page.getByText("PAGE 1").first()).toBeVisible();
  await page.getByLabel("Payment 1 amount",{ exact: true }).fill("100");
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Contract payments must add up exactly",
  );
  await page.getByLabel("Payment 1 amount",{ exact: true }).fill("200000");
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByText("Below reserve",{ exact: true })).toBeVisible();
});

test("pasted text fills every value: cash, reserve, payments and costs",async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button",{ name: "Analyze a new deal" }).click();
  await page.getByLabel("Payment clauses").fill(
    [
      "Contract value: INR 200000",
      "Opening cash: INR 80000 on 2026-11-01",
      "Minimum reserve: INR 20000",
      "Final: INR 200000 on 2027-01-15",
      "Expense: Materials purchase INR 70000 on 2026-11-05",
      "Expense: Production INR 50000 on 2026-11-20",
    ].join("\n"),
  );
  await page.getByRole("button",{ name: "Extract & review terms" }).click();
  await expect(page.getByText("Review extracted terms")).toBeVisible();
  // Step 2: the review panel is scrolled into view for verify-and-edit.
  await page.waitForFunction(() => {
    const el=document.getElementById("extraction-review");
    if(!el) return false;
    const r=el.getBoundingClientRect();
    return r.top>=-50&&r.top<window.innerHeight;
  });
  await expect(
    page.getByLabel("Contract value (INR)",{ exact: true }),
  ).toHaveValue("200000");
  await expect(
    page.getByLabel("Opening cash (INR)",{ exact: true }),
  ).toHaveValue("80000");
  await expect(page.getByLabel(/Minimum cash reserve \(INR\)/)).toHaveValue(
    "20000",
  );
  await expect(page.getByLabel("Payment 1 amount")).toHaveValue("200000");
  await expect(page.getByLabel("Cost 1 amount")).toHaveValue("70000");
  await expect(page.getByLabel("Cost 2 amount")).toHaveValue("50000");
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByText("Below reserve",{ exact: true })).toBeVisible();
  await expect(page.getByText("-₹40,000.00",{ exact: true }).first()).toBeVisible();
});

test("draft edits with $ patterns download literally; extraction keeps notes",async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button",{ name: "Try the supplier example" }).click();
  const notes=page.getByLabel(/Notes & assumptions/);
  await expect(notes).not.toHaveValue("");
  const originalNotes=await notes.inputValue();
  await page.getByRole("button",{ name: "Extract & review terms" }).click();
  await expect(page.getByText("Review extracted terms")).toBeVisible();
  // Extraction must not silently discard existing notes/assumptions.
  await expect(notes).toHaveValue(new RegExp(originalNotes.slice(0,30).replace(/[.*+?^${}()|[\]\\]/g,"\\$&")));
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{ name: "Calculate cash flow" }).click();
  await expect(page.getByText("Below reserve",{ exact: true })).toBeVisible();
  await page.getByRole("button",{ name: "Report",exact: true }).click();
  await page.getByRole("button",{ name: "Generate report",exact: true }).click();
  const draft=page.getByLabel(
    "Editable message · nothing is sent automatically",
  );
  await draft.fill("QA marker: please pay $& and $$ soon.");
  await expect(page.locator(".report-text")).toContainText(
    "QA marker: please pay $& and $$ soon.",
  );
  const download=page.waitForEvent("download");
  await page.getByRole("button",{ name: "Download report" }).click();
  const path=await (await download).path();
  const { readFileSync }=await import("node:fs");
  expect(readFileSync(path!,"utf8")).toContain(
    "QA marker: please pay $& and $$ soon.",
  );
  // A new scenario analysis must clear the previous report and editable draft.
  await page.getByRole("button",{ name: "Stress tests",exact: true }).click();
  await page.getByLabel("Project expense increase (%)").fill("10");
  await page.getByRole("button",{ name: "Run custom stress test" }).click();
  await expect(page.getByRole("heading",{ name: "Custom scenario",exact: true })).toBeVisible();
  await page.getByRole("button",{ name: "Report",exact: true }).click();
  await expect(page.getByRole("button",{ name: "Generate report",exact: true })).toBeVisible();
  await expect(page.getByLabel("Editable message · nothing is sent automatically")).toHaveCount(0);
  await page.getByRole("button",{ name: "Generate report",exact: true }).click();
  await expect(draft).not.toHaveValue(/QA marker/);
  await page.getByText("Preview report",{ exact: true }).click();
  await expect(page.locator(".report-text")).toContainText("expense_increase_pct=10");
});
