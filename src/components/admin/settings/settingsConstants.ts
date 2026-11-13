export const DEFAULT_CUSTOM_COLOR = "#10b981";
export const DEFAULT_BG_COLOR = "#0a0e0f";

export type CropTarget = "logo" | "cover" | "bg" | "welcome";
export type ViewTarget = "logo" | "bg";

export const CURRENCIES = ["TRY", "USD", "EUR", "GBP"];

/** key yalnızca liste satırı kimliği, kaydedilmez. */
export interface ReasonDraft {
  key: string;
  id: string;
  category: string;
  name: Record<string, string>;
}
export const MAX_REASONS = 12;
export const REASON_CATEGORIES = ["service", "food", "speed"] as const;
export const REASON_CATEGORY_LABEL_KEYS = {
  service: "settings_feedback_cat_service",
  food: "settings_feedback_cat_food",
  speed: "settings_feedback_cat_speed",
} as const;
let reasonCounter = 0;
/** Yeni (henüz kaydedilmemiş) sebep satırı için liste anahtarı. */
export function nextReasonKey(): string {
  return `new${++reasonCounter}`;
}

export type SettingsTab = "general" | "appearance" | "banners" | "contact";
export const SETTINGS_TABS: SettingsTab[] = ["general", "appearance", "banners", "contact"];
export const TAB_LABEL_KEYS = {
  general: "settings_tab_general",
  appearance: "settings_tab_appearance",
  banners: "settings_tab_banners",
  contact: "settings_tab_contact",
} as const;
