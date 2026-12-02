import { expect, Page, test } from "@playwright/test";

import { flatNavigation } from "../src/config/navigation";
import { UserRole } from "../src/types/auth";
import { expectNoErrorScreen, sidewaysScroll } from "./helpers";

/*
 * One read-only journey per role on a seeded backend (R-37): sign in, open
 * every page in that role's sidebar, and reach a page through the command
 * palette. Nothing is created or changed, so it's safe on shared staging.
 * Use single-role accounts, so the role signed in is the one tested.
 */

const signIn = async (page: Page, email: string, password: string) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
};

for (const role of Object.values(UserRole)) {
  // E2E_TENANT_ADMIN_EMAIL and so on, as the CI workflow passes them.
  const ENV = `E2E_${role.toUpperCase()}`;
  const email = process.env[`${ENV}_EMAIL`];
  const password = process.env[`${ENV}_PASSWORD`];
  const pages = flatNavigation(role)
    .map((item) => item.href)
    .filter((href): href is string => Boolean(href));

  test.describe(role, () => {
    test.skip(!process.env.E2E_BASE_URL, "Needs a seeded backend: set E2E_BASE_URL");
    test.skip(
      !email || !password,
      `Set ${ENV}_EMAIL and ${ENV}_PASSWORD to cover this role`,
    );

    test("opens every page in its sidebar", async ({ page }) => {
      await signIn(page, email!, password!);
      for (const path of pages) {
        await page.goto(path);
        await expect(page.locator("h1").first()).toBeVisible();
        await expectNoErrorScreen(page);
        expect(await sidewaysScroll(page), `${path} scrolls sideways`).toBe(0);
      }
    });

    test("the command palette reaches a page", async ({ page }) => {
      const target = flatNavigation(role).find(
        (item) => item.href && item.href !== "/dashboard",
      );
      test.skip(!target, "No page besides the dashboard");
      await signIn(page, email!, password!);
      await page.keyboard.press("Control+k");
      const search = page.getByRole("combobox");
      await expect(search).toBeVisible();
      await search.fill(target!.label);
      await search.press("Enter");
      await expect(page).toHaveURL(new RegExp(target!.href as string));
      await expectNoErrorScreen(page);
    });
  });
}
