import { test, expect } from "@playwright/test";

// TEST_ADMIN_EMAIL/PASSWORD tanımlı değilse atlanır.
const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;

test.skip(!email || !password, "TEST_ADMIN_EMAIL/PASSWORD tanımlı değil, admin testleri atlanıyor.");

async function login(page: import("@playwright/test").Page) {
  await page.goto("/admin/login");
  await page.getByLabel("E-posta").fill(email!);
  await page.getByLabel("Şifre").fill(password!);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/(admin\/(?!login$)[^/]+(\/products)?|superadmin)$/, { timeout: 10_000 });
}

test("giriş yapınca panele yönlendirilir", async ({ page }) => {
  await login(page);
});

test("oturum çerezi HttpOnly: JavaScript token'ı göremez", async ({ page }) => {
  await login(page);
  const session = (await page.context().cookies()).find((c) => c.name === "navigastro_token");
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe("Lax");
  expect(await page.evaluate(() => document.cookie)).not.toContain("navigastro_token");
});

test("çıkış yapınca oturum kapanır, yetkili sayfalar giriş ekranına yönlendirir", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: /Çıkış Yap/ }).first().click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/superadmin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("başka siteden gelen değiştirici istek geçitte reddedilir", async ({ request }) => {
  const res = await request.post("/bff/auth/login", {
    headers: { origin: "http://baska-site.example", "sec-fetch-site": "cross-site" },
    data: { identifier: email, password },
  });
  expect(res.status()).toBe(403);
});
