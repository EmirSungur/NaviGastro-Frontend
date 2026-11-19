import { test, expect, type APIRequestContext } from "@playwright/test";
import { dismissWelcomeBanner } from "./helpers";

// Görsel regresyon: müşteri menüsünün açık/koyu arka planda ekran görüntüsü, kayıtlı referansla karşılaştırılır.
// Referanslar işletim sistemine göre ayrı tutulur (yazı tipi işleme farkı); yalnızca VISUAL=1 ile çalışır.
//   referansı üret/güncelle: VISUAL=1 npx playwright test e2e/visual.spec.ts --update-snapshots
const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;
const slug = process.env.TEST_RESTAURANT_SLUG ?? "test-restoran";

test.skip(process.env.VISUAL !== "1" || !email || !password, "VISUAL=1 ve TEST_ADMIN_* gerekli.");
test.describe.configure({ mode: "serial" });
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });

let api: APIRequestContext;
let originalSettings: Record<string, unknown>;
let qrToken = "";
const created: { products: string[]; categories: string[] } = { products: [], categories: [] };

async function create(path: string, data: unknown): Promise<string> {
  const res = await api.post(`/bff/admin/${slug}/${path}`, { data });
  expect(res.ok(), `${path}: ${res.status()}`).toBeTruthy();
  return ((await res.json()) as { id: string }).id;
}

test.beforeAll(async ({ playwright, baseURL }) => {
  api = await playwright.request.newContext({ baseURL });
  expect((await api.post("/bff/auth/login", { data: { identifier: email, password } })).ok()).toBeTruthy();
  // Ayar kaydı henüz yoksa GET gövdesi boş döner: boş nesneyle devam edilir.
  const raw = await (await api.get(`/bff/admin/${slug}/settings`)).text();
  originalSettings = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};

  // Ekran görüntüsü sabit olsun diye adlar sabittir; önceki yarım kalmış çalıştırmanın artıkları temizlenir.
  const leftovers = (path: string) => api.get(`/bff/admin/${slug}/${path}`).then((r) => r.json() as Promise<{ id: string; name: { tr: string } }[]>);
  for (const pr of await leftovers("products")) if (["Serpme Kahvaltı", "Menemen", "Sucuklu Yumurta"].includes(pr.name.tr)) await api.delete(`/bff/admin/${slug}/products/${pr.id}`);
  for (const c of await leftovers("categories")) if (c.name.tr.startsWith("Görsel ")) await api.delete(`/bff/admin/${slug}/categories/${c.id}`);

  // Sabit içerik: kampanyalı + normal ürünler; biri iki kategoride.
  const a = await create("categories", { name: { tr: "Görsel Ana" }, sortOrder: 0 });
  const b = await create("categories", { name: { tr: "Görsel Kampanya" }, sortOrder: 1 });
  created.categories.push(a, b);
  const items = [
    { name: "Serpme Kahvaltı", price: 320, discountPrice: 256, categoryIds: [a, b] },
    { name: "Menemen", price: 140, discountPrice: null, categoryIds: [a] },
    { name: "Sucuklu Yumurta", price: 160, discountPrice: 120, categoryIds: [b] },
  ];
  for (const it of items) created.products.push(await create("products", { ...it, name: { tr: it.name }, primaryCategoryId: it.categoryIds[0] }));
});

test.afterAll(async () => {
  if (Object.keys(originalSettings).length) await api.put(`/bff/admin/${slug}/settings`, { data: originalSettings });
  for (const id of created.products) await api.delete(`/bff/admin/${slug}/products/${id}`);
  for (const id of created.categories) await api.delete(`/bff/admin/${slug}/categories/${id}`);
  await api.dispose();
});

for (const [name, color] of [["acik", "#ffffff"], ["koyu", "#14141a"]] as const) {
  test(`müşteri menüsü, ${name} arka plan`, async ({ page }) => {
    const res = await api.put(`/bff/admin/${slug}/settings`, { data: { ...originalSettings, menuBgColor: color } });
    expect(res.ok()).toBeTruthy();
    qrToken = ((await res.json()) as { qrToken: string }).qrToken;
    await page.goto(`/${slug}/menu?t=${qrToken}`);
    await dismissWelcomeBanner(page);
    await page.locator("main").waitFor();
    await expect(page).toHaveScreenshot(`menu-${name}.png`, {
      maxDiffPixelRatio: 0.02,
      // Menüdeki canlı/rastgele öğeler (ör. mevcut demo içeriği) sabit olmadığından yalnızca ürün alanı kıyaslanır.
      mask: [page.locator("header")],
      animations: "disabled",
    });
  });
}
