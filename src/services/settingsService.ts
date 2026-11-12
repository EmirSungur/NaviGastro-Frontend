import type { components } from "@/api/schema";
import type { Settings, SettingsPublic } from "@/lib/types";
import { apiFetch } from "./apiClient";
import { revalidateMenu } from "./revalidateMenu";

/** Ayarlar formunun gönderdiği alanlar; yönetim alanları (restoran kimliği, QR bilgisi) backend tarafından yönetilir. */
export type SettingsUpdatePayload = SettingsPublic & { feedbackEmail?: string | null };

export function toUpdateBody(payload: SettingsUpdatePayload): components["schemas"]["SettingsUpdateRequest"] {
  return {
    name: payload.name,
    logoUrl: payload.logoUrl,
    showLogoInMenu: payload.showLogoInMenu,
    coverImageUrl: payload.coverImageUrl,
    coverImages: payload.coverImages,
    coverSlideSeconds: payload.coverSlideSeconds,
    splashDurationMs: payload.splashDurationMs,
    currency: payload.currency,
    defaultLanguage: payload.defaultLanguage,
    theme: payload.theme,
    themeCustomColor: payload.themeCustomColor,
    menuBgColor: payload.menuBgColor,
    menuBgImageUrl: payload.menuBgImageUrl,
    nameFont: payload.nameFont,
    applyFontEverywhere: payload.applyFontEverywhere,
    categoryCards: payload.categoryCards,
    cardGlow: payload.cardGlow,
    googleReviewUrl: payload.googleReviewUrl,
    feedbackByEmail: payload.feedbackByEmail,
    feedbackEmail: payload.feedbackEmail ?? null,
    feedbackReasons: payload.feedbackReasons,
    instagramUrl: payload.instagramUrl,
    tiktokUrl: payload.tiktokUrl,
    xUrl: payload.xUrl,
    facebookUrl: payload.facebookUrl,
    contactPhone: payload.contactPhone,
    contactPhone2: payload.contactPhone2,
    contactAddress: payload.contactAddress,
    locationUrl: payload.locationUrl,
    welcomeImages: payload.welcomeImages,
    welcomeSlideSeconds: payload.welcomeSlideSeconds,
  };
}

export async function update(slug: string, payload: SettingsUpdatePayload): Promise<Settings> {
  const dto = await apiFetch<Settings>(`/admin/${slug}/settings`, {
    method: "PUT",
    body: JSON.stringify(toUpdateBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
}

export async function regenerateQrToken(slug: string, password: string): Promise<Settings> {
  const dto = await apiFetch<Settings>(`/admin/${slug}/settings/qr-token/regenerate`, {
    method: "POST",
    body: JSON.stringify({ password }),
  });
  await revalidateMenu(slug);
  return dto;
}
