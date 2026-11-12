import { test, expect } from "@playwright/test";

// TEST_MENU_SLUG/TOKEN tanımlı değilse atlanır.
const slug = process.env.TEST_MENU_SLUG;
const token = process.env.TEST_MENU_TOKEN;

test.skip(!slug, "TEST_MENU_SLUG tanımlı değil, müşteri menüsü testi atlanıyor.");

test("müşteri menüsü açılır ve bir ürüne tıklayınca detay modalı görünür", async ({ page }) => {
  const url = token ? `/${slug}/menu?t=${token}` : `/${slug}/menu`;
  await page.goto(url);

  await page.locator("main").getByRole("button").first().click();

  const firstProduct = page.locator("article").first();
  await expect(firstProduct).toBeVisible();

  await firstProduct.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
