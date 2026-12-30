import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("guests can explore and edit a fresh demo without signing in", async ({
  page,
}) => {
  const task = "Add filters to the support queue";
  const note = "Verified status and priority filters together in staging.";
  await page.goto("/");
  await page.getByRole("button", { name: "Try a demo" }).click();
  const demo = page.getByRole("region", { name: "Demo workspace" });
  await expect(demo).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Client Portal v2.", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "WORKSPACE" }).locator("option:checked"),
  ).toHaveText("E-Corp");
  await expect(
    page.getByRole("link", { name: "Platform Reliability", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "My Account" })).toHaveCount(0);

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(accessibility.violations.map(({ id }) => id)).toEqual([]);

  const create = page.getByRole("button", { name: "New task", exact: true });
  await create.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(create).toBeFocused();

  const mine = page.getByLabel("Assigned to me");
  const assignee = page.getByLabel("Filter by assignee");
  await mine.check();
  await expect(assignee.locator("option:checked")).toHaveText("Demo Guest");
  await assignee.selectOption("all");
  await expect(mine).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Clear filters" })).toHaveCount(
    0,
  );

  const status = page.getByLabel(`Status of ${task}`);
  await expect(status).toHaveValue("IN_PROGRESS");
  await status.selectOption("DONE");
  await expect(status).toHaveValue("DONE");
  const discussion = page.getByRole("button", {
    name: `Comments and activity for ${task}`,
  });
  const comments = page.getByRole("region", { name: /^Comments/ });
  await discussion.click();
  await expect(comments.getByText("Maya Chen", { exact: true })).toBeVisible();
  await page.getByLabel("Add a comment").fill(note);
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByText(note, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();

  await page.reload();
  await expect(demo).toBeVisible();
  await expect(status).toHaveValue("DONE");
  await discussion.click();
  await expect(page.getByText(note, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();

  await page.getByRole("button", { name: /Team members/ }).click();
  await expect(page.getByText("Maya Chen", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add member" })).toHaveCount(0);
  await page.getByRole("button", { name: /Archived projects/ }).click();
  await expect(
    page.getByRole("link", { name: "Portal v1 Launch" }),
  ).toBeVisible();

  await demo.getByRole("button", { name: "Exit demo" }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try a demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Client Portal v2.", exact: true }),
  ).toBeVisible();
  await expect(status).toHaveValue("IN_PROGRESS");
  await discussion.click();
  await expect(comments.getByText("Maya Chen", { exact: true })).toBeVisible();
  await expect(comments.getByText(note, { exact: true })).toHaveCount(0);
});
