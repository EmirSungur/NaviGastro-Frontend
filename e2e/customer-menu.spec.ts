import { test, expect } from "@playwright/test";
import { dismissWelcomeBanner } from "./helpers";

// TEST_MENU_SLUG/TOKEN tanımlı değilse atlanır.
const slug = process.env.TEST_MENU_SLUG;
const token = process.env.TEST_MENU_TOKEN;

test.skip(!slug, "TEST_MENU_SLUG tanımlı değil, müşteri menüsü testi atlanıyor.");

test("müşteri menüsü açılır ve bir ürüne tıklayınca detay modalı görünür", async ({ page }) => {
  const url = token ? `/${slug}/menu?t=${token}` : `/${slug}/menu`;
  await page.goto(url);
  await dismissWelcomeBanner(page);

  // Kategori kartı modunda ürünler kategoriye girince listelenir; liste modunda doğrudan görünür.
  const firstProduct = page.locator("article").first();
  await page.locator("main").waitFor();
  const listedDirectly = await firstProduct.waitFor({ timeout: 4000 }).then(() => true, () => false);
  if (!listedDirectly) await page.locator("main").getByRole("button").first().click();
  await expect(firstProduct).toBeVisible();

  await firstProduct.click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
