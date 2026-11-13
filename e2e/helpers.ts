import { expect, type Page } from "@playwright/test";

/** Menü açılınca (splash sonrası) bir kez çıkan karşılama banner'ı sonraki tıklamaları engeller: varsa kapatır. */
export async function dismissWelcomeBanner(page: Page): Promise<void> {
  const banner = page.getByRole("dialog", { name: "Banner" });
  try {
    await banner.waitFor({ state: "visible", timeout: 6000 });
    await page.keyboard.press("Escape");
    await expect(banner).toBeHidden();
  } catch {
    // banner tanımlı değil ya da zaten kapalı
  }
}
