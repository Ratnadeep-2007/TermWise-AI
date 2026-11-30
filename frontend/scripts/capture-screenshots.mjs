import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const baseURL = process.argv[2] || "http://127.0.0.1:8000";
const directory = fileURLToPath(new URL("../../docs/screenshots/", import.meta.url));
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [profile, width, height] of [["desktop", 1440, 1000], ["mobile", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const capture = async (name) => {
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.scrollTo(0, 0);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
        throw new Error(`${profile}/${name}: horizontal page overflow`);
      }
      const filename = profile === "desktop" ? name : `mobile-${name}`;
      await page.screenshot({ path: `${directory}/${filename}.png`, fullPage: true });
    };
    await page.goto(baseURL);
    await capture("overview");
    await page.getByRole("button", { name: "Try the supplier example" }).click();
    await page.getByRole("heading", { name: "Cash available" }).waitFor();
    await page.locator(".toast").waitFor({ state: "hidden" });
    await capture("inputs");
    await page.getByRole("button", { name: "Extract & review terms" }).click();
    await page.getByRole("heading", { name: "Review extracted terms" }).waitFor();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Calculate cash flow" }).click();
    await page.locator(".chart").waitFor();
    await page.locator(".toast").waitFor({ state: "hidden" });
    await capture("timeline");
    await page.getByRole("button", { name: "Overview", exact: true }).click();
    await capture("overview-result");
    if (profile === "mobile") {
      await page.screenshot({ path: `${directory}/mobile.png`, fullPage: true });
    }
    await page.getByRole("button", { name: "Stress tests", exact: true }).click();
    await capture("stress");
    await page.getByRole("button", { name: "Counteroffer", exact: true }).click();
    await page.getByRole("button", { name: "Find workable terms", exact: true }).click();
    await page.getByRole("heading", { name: "Payment options found" }).waitFor();
    await capture("counteroffer");
    await page.getByRole("button", { name: "Prepare decision report" }).click();
    await page.getByRole("button", { name: "Generate report", exact: true }).click();
    await page.getByRole("heading", { name: "Negotiation draft" }).waitFor();
    await capture("report");
    if (errors.length) throw new Error(errors.join("\n"));
    await page.close();
    console.log(`${profile}: captured seven screens; no page errors or horizontal overflow`);
  }
} finally {
  await browser.close();
}
