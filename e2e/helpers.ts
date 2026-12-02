import { expect, Page } from "@playwright/test";

/** How far the page scrolls sideways; pages must never (0). */
export const sidewaysScroll = (page: Page) =>
  page.evaluate(() => {
    const el = document.scrollingElement ?? document.documentElement;
    return el.scrollWidth - el.clientWidth;
  });

/** The page loaded without Next's error screen or our own error page. */
export const expectNoErrorScreen = async (page: Page) => {
  await expect(
    page.getByText("Application error: a client-side exception"),
  ).toHaveCount(0);
  await expect(page.getByText("This page ran into a problem")).toHaveCount(0);
  await expect(page.getByText("Something went wrong on our side")).toHaveCount(0);
};
