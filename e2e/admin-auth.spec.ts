import { test, expect } from "@playwright/test";

// Bu test gerçek bir admin hesabı gerektirir.
// TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD tanımlı değilse test atlanır.
const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;

test.skip(!email || !password, "TEST_ADMIN_EMAIL/PASSWORD tanımlı değil, admin girişi testi atlanıyor.");

test("admin girişi yapılıp restoran paneline yönlendirilir", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("E-posta").fill(email!);
  await page.getByLabel("Şifre").fill(password!);
  await page.getByRole("button", { name: "Giriş Yap" }).click();

  await expect(page).toHaveURL(/\/admin\/[^/]+$/, { timeout: 10_000 });
});
