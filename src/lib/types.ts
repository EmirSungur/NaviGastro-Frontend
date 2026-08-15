export type Lang = "tr" | "en" | "ru" | "de";

export interface LocalizedText {
  tr: string;
  en?: string | null;
  ru?: string | null;
  de?: string | null;
}

export interface Settings {
  id: number;
  restaurant_id: string;
  name: string;
  logo_url: string | null;
  show_logo_in_menu: boolean;
  cover_image_url: string | null;
  cover_images: string[];
  cover_slide_seconds: number;
  splash_duration_ms: number;
  currency: string;
  default_language: Lang;
  qr_token: string | null;
  qr_regenerated_at: string | null;
  theme: string;
  theme_custom_color: string | null;
  menu_bg_color: string | null;
  menu_bg_image_url: string | null;
  name_font: string;
  apply_font_everywhere: boolean;
  category_cards: boolean;
  card_glow: boolean;
  google_review_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  x_url: string | null;
  facebook_url: string | null;
  contact_phone: string | null;
  contact_phone_2: string | null;
  contact_address: string | null;
  location_url: string | null;
  welcome_images: string[];
  welcome_slide_seconds: number;
  updated_at: string;
}

export interface Allergen {
  id: string;
  name: LocalizedText;
  color: string;
  sort_order: number;
  created_at: string;
}

export interface Tag {
  id: string;
  name: LocalizedText;
  emoji: string;
  color: string;
  is_quick_filter: boolean;
  sort_order: number;
  created_at: string;
}

export interface Category {
  id: string;
  name: LocalizedText;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  is_wide: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: LocalizedText;
  description: LocalizedText | null;
  ingredients: LocalizedText | null;
  price: number;
  discount_price: number | null;
  image_url: string | null;
  gallery_urls: string[];
  tag_ids: string[];
  allergen_ids: string[];
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
}

export function localizedName(item: { name: LocalizedText }, lang: Lang): string {
  if (lang === "tr") return item.name.tr;
  return item.name[lang] || item.name.en || item.name.tr;
}

export function localizedDescription(item: { description: LocalizedText | null }, lang: Lang): string | null {
  if (!item.description) return null;
  if (lang === "tr") return item.description.tr ?? null;
  return item.description[lang] || item.description.en || item.description.tr || null;
}

export function localizedAllergenName(item: Allergen, lang: Lang): string {
  return localizedName(item, lang);
}

export function localizedTagName(item: Tag, lang: Lang): string {
  return localizedName(item, lang);
}

export function localizedIngredients(item: { ingredients: LocalizedText | null }, lang: Lang): string | null {
  if (!item.ingredients) return null;
  if (lang === "tr") return item.ingredients.tr ?? null;
  return item.ingredients[lang] || item.ingredients.en || item.ingredients.tr || null;
}
