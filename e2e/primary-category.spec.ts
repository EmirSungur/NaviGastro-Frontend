import { test, expect, type APIRequestContext, type Page } from "@playwright/test";

// Ana/yan kategori uçtan uca: tarayıcı + Next geçidi (/bff) + gerçek backend + veritabanı.
// Test restoranında kendi verisini oluşturur, sonunda siler. TEST_ADMIN_* ve TEST_RESTAURANT_SLUG (varsayılan test-restoran) gerekir.
const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;
const slug = process.env.TEST_RESTAURANT_SLUG ?? "test-restoran";

test.skip(!email || !password, "TEST_ADMIN_EMAIL/PASSWORD tanımlı değil, ana/yan kategori testi atlanıyor.");
test.describe.configure({ mode: "serial" });

const run = Date.now().toString(36);
const names = { main: `E2E Kahvaltı ${run}`, side: `E2E Kampanya ${run}`, product: `E2E Serpme ${run}` };
let api: APIRequestContext;
let ids: { main: string; side: string; product: string };

async function post(path: string, data: unknown) {
  const res = await api.post(`/bff/admin/${slug}/${path}`, { data });
  expect(res.ok(), `${path}: ${res.status()}`).toBeTruthy();
  return (await res.json()) as { id: string; primaryCategoryId?: string | null; categoryIds?: string[]; price?: number };
}

test.beforeAll(async ({ playwright, baseURL }) => {
  api = await playwright.request.newContext({ baseURL });
  const login = await api.post("/bff/auth/login", { data: { identifier: email, password } });
  expect(login.ok()).toBeTruthy();
  const main = await post("categories", { name: { tr: names.main } });
  const side = await post("categories", { name: { tr: names.side } });
  const product = await post("products", {
    name: { tr: names.product },
    price: 320,
    categoryIds: [main.id, side.id],
    primaryCategoryId: main.id,
  });
  ids = { main: main.id, side: side.id, product: product.id };
});

test.afterAll(async () => {
  if (ids) {
    await api.delete(`/bff/admin/${slug}/products/${ids.product}`);
    await api.delete(`/bff/admin/${slug}/categories/${ids.main}`);
    await api.delete(`/bff/admin/${slug}/categories/${ids.side}`);
  }
  await api.dispose();
});

async function loginInBrowser(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("E-posta").fill(email!);
  await page.getByLabel("Şifre").fill(password!);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/admin\/(?!login$)[^/]+(\/[^/]+)?$/, { timeout: 10_000 });
}

const group = (page: Page, title: string) => page.getByRole("heading", { name: title }).locator("xpath=..");

test("fiyat listesinde ürün iki kategoride görünür, yalnızca ana kategorideki satır düzenlenir", async ({ page }) => {
  await loginInBrowser(page);
  await page.goto(`/admin/${slug}/prices`);
  await page.getByRole("button", { name: /Kilitli/ }).click();

  const primary = group(page, names.main).getByRole("spinbutton").first();
  const secondary = group(page, names.side).getByRole("spinbutton").first();
  await expect(primary).toBeEnabled();
  await expect(secondary).toBeDisabled();
  await expect(secondary).toHaveValue("320");
  await expect(group(page, names.side).getByText(/fiyat ana kategoriden/)).toBeVisible();

  // ana satırda yazılan fiyat yan satırda anında görünür
  await primary.fill("350");
  await expect(secondary).toHaveValue("350");
});

test("ürün formunda '1. yap' ana kategoriyi değiştirir; fiyat satırı yer değiştirir", async ({ page }) => {
  await loginInBrowser(page);
  await page.goto(`/admin/${slug}/products`);
  await page.getByRole("button", { name: /Kilitli/ }).click();
  await page.getByPlaceholder(/Ürün adına göre ara/).fill(names.product);

  // satırın düzenle düğmesi
  await page.getByRole("button", { name: "Düzenle" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("button[aria-haspopup=listbox]").first().click();
  await expect(dialog.getByText("1.", { exact: true })).toBeVisible();

  const option = dialog.getByRole("option", { name: new RegExp(names.side) });
  await option.getByRole("button", { name: "1. yap" }).click();
  await dialog.getByRole("button", { name: /Kaydet/ }).click();
  await expect(dialog).toBeHidden();

  // API'de ana kategori artık "Kampanya"
  const res = await api.get(`/bff/admin/${slug}/products`);
  const saved = ((await res.json()) as { id: string; primaryCategoryId: string; categoryIds: string[] }[]).find((p) => p.id === ids.product)!;
  expect(saved.primaryCategoryId).toBe(ids.side);
  expect(saved.categoryIds[0]).toBe(ids.side);

  // fiyat listesinde düzenlenebilir satır artık Kampanya'da
  await page.goto(`/admin/${slug}/prices`);
  await page.getByRole("button", { name: /Kilitli/ }).click();
  await expect(group(page, names.side).getByRole("spinbutton").first()).toBeEnabled();
  await expect(group(page, names.main).getByRole("spinbutton").first()).toBeDisabled();
});

test("API: ana kategori ürünün kategorileri dışında olamaz", async () => {
  const res = await api.put(`/bff/admin/${slug}/products/${ids.product}`, {
    data: { name: { tr: names.product }, price: 320, categoryIds: [ids.main], primaryCategoryId: ids.side },
  });
  expect(res.status()).toBe(400);
  expect(((await res.json()) as { code: string }).code).toBe("INVALID_CATEGORY");
});
