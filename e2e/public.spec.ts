import { expect, test } from "@playwright/test";

import { expectNoErrorScreen, sidewaysScroll } from "./helpers";

// Pages anyone can open. They need no backend to render.
const PUBLIC = [
  "/",
  "/how-it-works",
  "/who-its-for",
  "/fees",
  "/security",
  "/faq",
  "/contact",
  "/sign-in",
  "/warehouse-sign-in",
  "/forgot-password",
];

// The public site's menu, and where each item goes.
const SITE_MENU = [
  { name: "How it works", path: "/how-it-works" },
  { name: "Who it's for", path: "/who-its-for" },
  { name: "Fees", path: "/fees" },
  { name: "Security", path: "/security" },
  { name: "FAQ", path: "/faq" },
  { name: /^Contact/, path: "/contact" },
];

for (const path of PUBLIC) {
  test(`${path} renders and never scrolls sideways`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("h1, h2").first()).toBeVisible();
    await expectNoErrorScreen(page);
    expect(await sidewaysScroll(page)).toBe(0);
  });
}

test("each menu item opens a page of its own", async ({ page }) => {
  await page.goto("/");
  for (const { name, path } of SITE_MENU) {
    // Phones keep the menu behind a button.
    const toggle = page.getByRole("button", { name: "Open menu" });
    let menu = page.getByRole("banner");
    if (await toggle.isVisible()) {
      await toggle.click();
      menu = page.getByRole("navigation", { name: "Menu" });
    }
    await menu.getByRole("link", { name }).first().click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.locator("h1")).toBeVisible();
  }
});

test("sign-in asks for an email and a password", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});

test("an unknown address shows the 404 page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "We couldn't find that page" }),
  ).toBeVisible();
  await expect(page).toHaveTitle(/Page not found/);
  expect(await sidewaysScroll(page)).toBe(0);
});

test("app pages send a signed-out visitor to sign-in, with a way back", async ({
  page,
}) => {
  await page.goto("/receipt-management");
  await expect(page).toHaveURL(/\/sign-in\?.*next=%2Freceipt-management/);
});
