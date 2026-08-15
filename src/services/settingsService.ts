import type { Settings } from "@/lib/types";
import { apiFetch } from "./apiClient";
import type { SettingsAdminDto } from "./backendTypes";
import { mapSettingsAdmin } from "./mappers";
import { revalidateMenu } from "./revalidateMenu";

/** SettingsClient'ın zaten kurduğu (snake_case) payload şekli — burada backend'in camelCase body'sine çevrilir. */
export type SettingsUpdatePayload = Omit<
  Settings,
  "id" | "restaurant_id" | "qr_token" | "qr_regenerated_at" | "updated_at"
>;

export function toUpdateBody(payload: SettingsUpdatePayload) {
  return {
    name: payload.name,
    logoUrl: payload.logo_url,
    showLogoInMenu: payload.show_logo_in_menu,
    coverImageUrl: payload.cover_image_url,
    coverImages: payload.cover_images,
    coverSlideSeconds: payload.cover_slide_seconds,
    splashDurationMs: payload.splash_duration_ms,
    currency: payload.currency,
    defaultLanguage: payload.default_language,
    theme: payload.theme,
    themeCustomColor: payload.theme_custom_color,
    menuBgColor: payload.menu_bg_color,
    menuBgImageUrl: payload.menu_bg_image_url,
    nameFont: payload.name_font,
    applyFontEverywhere: payload.apply_font_everywhere,
    categoryCards: payload.category_cards,
    cardGlow: payload.card_glow,
    googleReviewUrl: payload.google_review_url,
    instagramUrl: payload.instagram_url,
    tiktokUrl: payload.tiktok_url,
    xUrl: payload.x_url,
    facebookUrl: payload.facebook_url,
    contactPhone: payload.contact_phone,
    contactPhone2: payload.contact_phone_2,
    contactAddress: payload.contact_address,
    locationUrl: payload.location_url,
    welcomeImages: payload.welcome_images,
    welcomeSlideSeconds: payload.welcome_slide_seconds,
  };
}

export async function update(slug: string, payload: SettingsUpdatePayload): Promise<Settings> {
  const dto = await apiFetch<SettingsAdminDto>(`/admin/${slug}/settings`, {
    method: "PUT",
    body: JSON.stringify(toUpdateBody(payload)),
  });
  await revalidateMenu(slug);
  return mapSettingsAdmin(dto);
}

export async function regenerateQrToken(slug: string, password: string): Promise<Settings> {
  const dto = await apiFetch<SettingsAdminDto>(`/admin/${slug}/settings/qr-token/regenerate`, {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  await revalidateMenu(slug);
  return mapSettingsAdmin(dto);
}
