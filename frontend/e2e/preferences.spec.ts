import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("language and theme persist without changing form drafts or board data", async ({
  page,
}) => {
  await page.goto("/");
  const german = page.getByRole("radio", { name: "Deutsch" });
  const english = page.getByRole("radio", { name: "English" });
  const root = page.locator("html");
  const repository = page.getByRole("link", { name: /TeamSync .*GitHub/ });
  await expect(repository).toHaveAttribute(
    "href",
    "https://github.com/VedantBandre/TeamSync",
  );
  await expect(repository).toHaveAttribute("target", "_blank");
  await expect(repository).toHaveAttribute("rel", /noopener noreferrer/);
  await expect(english).toBeChecked();
  await page.getByLabel("Username").fill("My draft");
  await german.check();
  await expect(root).toHaveAttribute("lang", "de");
  await expect(page.getByLabel("Benutzername")).toHaveValue("My draft");
  await expect(page).toHaveTitle("Anmelden · TeamSync");
  await page.getByRole("button", { name: "Dunkler Modus" }).click();
  await page.getByRole("button", { name: "Demo ausprobieren" }).click();
  const task = "Add filters to the support queue";
  const card = page.getByRole("heading", { name: task });
  await expect(card).toBeVisible();
  await page.reload();
  await expect(card).toBeVisible();
  await expect(german).toBeChecked();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(root).toHaveAttribute("lang", "de");
  await expect(repository).toHaveAccessibleName(/TeamSync auf GitHub/);
  await expect(
    page.getByLabel("Status von „" + task + "“").locator("option:checked"),
  ).toHaveText("In Arbeit");
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(accessibility.violations.map(({ id }) => id)).toEqual([]);

  await page.getByRole("button", { name: "Neue Aufgabe", exact: true }).click();
  await expect(page.getByLabel("Aufgabentitel")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByLabel("Nach Priorität filtern").selectOption("HIGH");
  await expect(
    page.getByRole("button", { name: "Filter zurücksetzen" }),
  ).toBeVisible();
  await german.focus();
  await page.keyboard.press("ArrowRight");
  await expect(english).toBeChecked();
  await expect(root).toHaveAttribute("lang", "en");
  await expect(page.getByLabel("Filter by priority")).toHaveValue("HIGH");
  await expect(
    page.getByRole("button", { name: "Clear filters" }),
  ).toBeVisible();
  await expect(card).toBeVisible();
  await expect(page.getByRole("button", { name: "Dark mode" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
