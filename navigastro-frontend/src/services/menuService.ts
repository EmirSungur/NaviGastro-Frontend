import type { Allergen, Category, Product, Settings, Tag } from "@/lib/types";
import { apiRequest } from "./apiClient";
import type { PublicMenuDto } from "./backendTypes";
import { mapAllergen, mapCategory, mapProduct, mapSettingsPublic, mapTag } from "./mappers";

export interface PublicMenuResult {
  ok: boolean;
  reason?: "not_found" | "invalid_token";
  settings: Settings | null;
  categories: Category[];
  products: Product[];
  allergens: Allergen[];
  tags: Tag[];
}

/** Herkese açık — /api/menu/{slug}?t=token. Kimlik doğrulama gerektirmez (token=null). */
export async function getPublicMenu(slug: string, token?: string | null): Promise<PublicMenuResult> {
  const query = token ? `?t=${encodeURIComponent(token)}` : "";
  const dto = await apiRequest<PublicMenuDto>(`/menu/${slug}${query}`, null);

  return {
    ok: dto.ok,
    reason: dto.reason,
    settings: dto.settings ? mapSettingsPublic(dto.settings) : null,
    categories: (dto.categories ?? []).map(mapCategory),
    products: (dto.products ?? []).map(mapProduct),
    allergens: (dto.allergens ?? []).map(mapAllergen),
    tags: (dto.tags ?? []).map(mapTag),
  };
}
