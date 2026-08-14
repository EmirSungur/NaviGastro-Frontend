import { test, expect } from "@playwright/test";

// Bu test gerçek bir restoran slug'ı ve QR token'ı gerektirir.
// TEST_MENU_SLUG ve TEST_MENU_TOKEN tanımlı değilse test atlanır.
const slug = process.env.TEST_MENU_SLUG;
const token = process.env.TEST_MENU_TOKEN;

test.skip(!slug, "TEST_MENU_SLUG tanımlı değil, müşteri menüsü testi atlanıyor.");

test("müşteri menüsü açılır ve bir ürüne tıklayınca detay modalı görünür", async ({ page }) => {
  const url = token ? `/menu/${slug}?t=${token}` : `/menu/${slug}`;
  await page.goto(url);

  const firstProduct = page.locator("article").first();
  await expect(firstProduct).toBeVisible();

  await firstProduct.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
