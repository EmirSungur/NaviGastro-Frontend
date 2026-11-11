import type { Allergen, Category, Product, SettingsPublic, Tag } from "@/lib/types";
import { apiRequest } from "./apiClient";

export interface PublicMenuResult {
  ok: boolean;
  reason?: "not_found" | "invalid_token" | "inactive";
  settings: SettingsPublic | null;
  categories: Category[];
  products: Product[];
  allergens: Allergen[];
  tags: Tag[];
}

/** Backend'in menü cevabı; liste alanları hata durumunda null gelebilir. */
interface PublicMenuResponse {
  ok: boolean;
  reason?: PublicMenuResult["reason"];
  settings: SettingsPublic | null;
  categories: Category[] | null;
  products: Product[] | null;
  allergens: Allergen[] | null;
  tags: Tag[] | null;
}

/** Herkese açık — /api/menu/{slug}?t=token. Kimlik doğrulama gerektirmez (token=null). */
export async function getPublicMenu(slug: string, token?: string | null): Promise<PublicMenuResult> {
  const query = token ? `?t=${encodeURIComponent(token)}` : "";
  const res = await apiRequest<PublicMenuResponse>(`/menu/${slug}${query}`, null);

  return {
    ok: res.ok,
    reason: res.reason,
    settings: res.settings,
    categories: res.categories ?? [],
    products: res.products ?? [],
    allergens: res.allergens ?? [],
    tags: res.tags ?? [],
  };
}
