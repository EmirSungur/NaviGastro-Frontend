import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { dismissWelcomeBanner } from "./helpers";

// Gerçek bir restoran (slug + QR token) ve o restorana erişimi olan yönetici gerekir; yoksa atlanır.
// Değerlendirme e-postası gönderilmez ya da log'a yazılır (test/dev profilinde SMTP yok). IP başına 10 dk'da 5 sınırı vardır:
// bu dosya çalıştırma başına yalnızca 1 gerçek değerlendirme gönderir (diğer testler arayüz durumunu denetler).
const slug = process.env.TEST_MENU_SLUG;
const token = process.env.TEST_MENU_TOKEN;
const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;

test.skip(!slug || !token || !email || !password, "TEST_MENU_SLUG/TOKEN ve TEST_ADMIN_* gerekli, değerlendirme testleri atlanıyor.");
test.describe.configure({ mode: "serial" });

type Settings = Record<string, unknown>;
let original: Settings;
let api: APIRequestContext;

test.beforeAll(async ({ playwright, baseURL }) => {
  // /bff geçidi çerezi tutar: giriş yapan bağlam sonraki isteklerde oturumlu kalır.
  api = await playwright.request.newContext({ baseURL });
  const login = await api.post("/bff/auth/login", { data: { identifier: email, password } });
  expect(login.ok()).toBeTruthy();
  original = (await (await api.get(`/bff/admin/${slug}/settings`)).json()) as Settings;
  const enable = await api.put(`/bff/admin/${slug}/settings`, {
    data: { ...original, feedbackByEmail: true, feedbackEmail: "e2e@test.dev" },
  });
  expect(enable.ok()).toBeTruthy();
});

test.afterAll(async () => {
  // Ayarı eski hâline döndür (test restoranı kirlenmesin).
  await api.put(`/bff/admin/${slug}/settings`, { data: original });
  await api.dispose();
});

async function openForm(page: Page) {
  await page.goto(`/${slug}/menu?t=${token}`);
  await dismissWelcomeBanner(page);
  await page.getByRole("button", { name: /Bizi Değerlendirin/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

async function fillBasics(page: Page, dialog: ReturnType<Page["getByRole"]>) {
  await dialog.locator("#fb-table").fill("E2E-1");
  const staff = dialog.locator("fieldset button[aria-pressed]");
  if ((await staff.count()) > 0) await staff.first().click();
  void page;
}

const rate = (dialog: ReturnType<Page["getByRole"]>, row: number, stars: number) =>
  dialog.getByRole("radiogroup").nth(row).getByRole("radio").nth(stars - 1).click();

test("3 yıldız nötrdür: sebep istenmez, gönderim açılır", async ({ page }) => {
  const dialog = await openForm(page);
  await fillBasics(page, dialog);
  for (const row of [0, 1, 2]) await rate(dialog, row, 3);
  await expect(dialog.getByText("Neyi daha iyi yapabilirdik?")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Gönder" })).toBeEnabled();
});

test("yüksek puanda sebep istenmez, gönderim açılır", async ({ page }) => {
  const dialog = await openForm(page);
  await fillBasics(page, dialog);
  for (const row of [0, 1, 2]) await rate(dialog, row, 5);
  await expect(dialog.getByText("Neyi daha iyi yapabilirdik?")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Gönder" })).toBeEnabled();
});

test("1-2 yıldızda sebep zorunlu: seçilince gönderilir", async ({ page }) => {
  const dialog = await openForm(page);
  await fillBasics(page, dialog);
  await rate(dialog, 0, 1);
  await rate(dialog, 1, 5);
  await rate(dialog, 2, 5);

  const send = dialog.getByRole("button", { name: "Gönder" });
  await expect(dialog.getByText("Neyi daha iyi yapabilirdik?")).toBeVisible();
  await expect(send).toBeDisabled();

  await dialog.locator('p:has-text("Neyi daha iyi yapabilirdik?") + div button').first().click();
  await expect(send).toBeEnabled();
  await send.click();
  await expect(dialog.getByText("Teşekkürler!")).toBeVisible();
});
