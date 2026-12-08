import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const openDemo = async (page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).first().click();
  await expect(page.getByRole("heading", { name: "What would you like to write?" })).toBeVisible();
};
const openExample = async (page) => {
  await page.goto("/app/library");
  await page.getByRole("link", { name: "How to choose your first house plant" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /house plant/ })).toBeVisible();
};

test("writes a draft in front of you, improves it and brings the old one back", async ({ page }) => {
  await openDemo(page);
  await page.getByLabel("What is it about?").fill("Opening a new bakery");
  await page.getByLabel("Points to include").fill("Opens very early. Free bread. Hot coffee. Open all day.");
  await page.getByRole("button", { name: "Write my draft" }).click();
  await expect(page.getByText("It opens when it’s done")).toBeVisible();
  const draft = page.getByLabel("Draft", { exact: true });
  await expect(draft).toHaveValue(/bakery/);
  const original = await draft.inputValue();

  await page.getByRole("button", { name: "Shorter" }).click();
  await page.getByRole("button", { name: "Use this" }).click();
  await expect(draft).not.toHaveValue(original);
  await expect(page.getByText("You have unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("You have unsaved changes")).toBeHidden();

  const history = page.locator("section", { hasText: "Earlier versions" });
  await history.getByRole("listitem").first().getByRole("button").click();
  await page.getByRole("button", { name: "Bring this back" }).click();
  await expect(draft).toHaveValue(original);
});

test("changes only the part that is selected", async ({ page }) => {
  await openDemo(page);
  await openExample(page);
  const draft = page.getByLabel("Draft", { exact: true });
  await draft.fill("Keep this. This is very good. Keep that.");
  await draft.press("Control+Home");
  for (let i = 0; i < 11; i++) await draft.press("ArrowRight");
  for (let i = 0; i < 18; i++) await draft.press("Shift+ArrowRight");
  await expect(page.getByText("Changes the part you selected")).toBeVisible();
  await page.getByRole("button", { name: "Clearer" }).click();
  await page.getByRole("button", { name: "Use this" }).click();
  await expect(draft).toHaveValue("Keep this. This is good. Keep that.");
});

test("turns a blog post into an email and plans it", async ({ page }) => {
  await openDemo(page);
  await openExample(page);
  await page.getByRole("button", { name: /^Email/ }).click();
  await expect(page.getByLabel("Draft", { exact: true })).toHaveValue(/^Subject:/);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  await page.getByLabel("Publish on").fill(today);
  await page.getByLabel("Title in your library").fill("Planned in a test");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("You have unsaved changes")).toBeHidden();
  await page.goto("/app/calendar");
  await expect(page.getByRole("cell", { name: /Planned in a test/ })).toBeVisible();
});

const PAGES = ["", "/library", "/calendar", "/projects", "/voice", "/plan", "/settings"];

test("works at the width of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openDemo(page);
  const fits = async (name) => expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBeLessThanOrEqual(360);
  for (const path of PAGES) {
    await page.goto(`/app${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await fits(path);
  }
  await openExample(page);
  await fits("editor");
});

for (const theme of ["light", "dark"]) {
  test(`has no accessibility faults in ${theme} mode`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    const check = async (name) => {
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`), name).toEqual([]);
    };
    await page.goto("/");
    await check("front page");
    await openDemo(page);
    for (const path of PAGES) {
      await page.goto(`/app${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await check(path || "write");
    }
    await openExample(page);
    await check("editor");
    await page.getByRole("button", { name: "Preview" }).click();
    await check("preview");
  });
}
