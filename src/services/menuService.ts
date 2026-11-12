import type { Allergen, Category, Product, SettingsPublic, StaffMember, Tag } from "@/lib/types";
import { apiRequest } from "./apiClient";

export interface PublicMenuResult {
  ok: boolean;
  reason?: "not_found" | "invalid_token" | "inactive";
  settings: SettingsPublic | null;
  categories: Category[];
  products: Product[];
  allergens: Allergen[];
  tags: Tag[];
  staff: StaffMember[];
}

interface PublicMenuResponse {
  ok: boolean;
  reason?: PublicMenuResult["reason"];
  settings: SettingsPublic | null;
  categories: Category[] | null;
  products: Product[] | null;
  allergens: Allergen[] | null;
  tags: Tag[] | null;
  staff: StaffMember[] | null;
}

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
    staff: res.staff ?? [],
  };
}

export interface FeedbackPayload {
  tableNumber: string;
  staffId: string | null;
  serviceRating: number;
  foodRating: number;
  speedRating: number;
  comment: string | null;
  reasons: string[];
}

/** Hata olursa ApiError (code) fırlatır; değerlendirme saklanmaz. */
export async function sendFeedback(slug: string, token: string | null, payload: FeedbackPayload): Promise<void> {
  const query = token ? `?t=${encodeURIComponent(token)}` : "";
  await apiRequest<void>(`/menu/${slug}/feedback${query}`, null, { method: "POST", body: JSON.stringify(payload) });
}
