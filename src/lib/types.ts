import type { components } from "@/api/schema";

// Alan nesneleri backend sözleşmesinden (src/api/schema.d.ts, `npm run gen:api` ile üretilir) türetilir; elle
// yazılmış kopyalar yoktur. Yalnızca aşağıdaki iki daraltma frontend'e özgüdür: çok dilli metin ve dil kodu.
type S = components["schemas"];

export type Lang = "tr" | "en" | "ru" | "de";

/** Backend çok dilli metni {tr, en, ...} sözlüğü olarak taşır; frontend bunu bilinen dillerle daraltır. */
export interface LocalizedText {
  tr: string;
  en?: string | null;
  ru?: string | null;
  de?: string | null;
}

type WithLocalizedName<T extends { name: unknown }> = Omit<T, "name"> & { name: LocalizedText };

/** Müşteri menüsüne giden ayarlar; qrToken ve yönetim alanları içermez. */
export type SettingsPublic = Omit<S["SettingsPublicResponse"], "defaultLanguage"> & { defaultLanguage: Lang };

/** Yönetim panelindeki ayarlar: müşteri menüsü alanlarına ek olarak restoran kimliği ve QR bilgisi. */
export type Settings = Omit<S["SettingsAdminResponse"], "defaultLanguage"> & { defaultLanguage: Lang };

export type Allergen = WithLocalizedName<S["AllergenResponse"]>;
export type StaffMember = S["StaffResponse"];
export type FeedbackReasonItem = S["FeedbackReasonItem"];
export type Tag = WithLocalizedName<S["TagResponse"]>;
export type Category = WithLocalizedName<S["CategoryResponse"]>;

export type Product = Omit<S["ProductResponse"], "name" | "description" | "ingredients"> & {
  name: LocalizedText;
  description: LocalizedText | null;
  ingredients: LocalizedText | null;
};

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

/** Backend'e giden çok dilli metin: boş (null/undefined) diller çıkarılır, sözleşmedeki {dil: metin} biçimi korunur. */
export function toLocalizedMap(text: LocalizedText): { [lang: string]: string } {
  return Object.fromEntries(Object.entries(text).filter(([, v]) => typeof v === "string"));
}
