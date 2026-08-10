import type { Lang } from "@/lib/types";

const LOCALE_MAP: Record<Lang, string> = { tr: "tr-TR", en: "en-US", ru: "ru-RU", de: "de-DE" };

export function formatPrice(price: number, currency: string, lang: Lang): string {
  const symbol = currency === "TRY" ? "₺" : currency;
  const value = price.toLocaleString(LOCALE_MAP[lang], {
    minimumFractionDigits: price % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${value} ${symbol}`;
}

export function discountPercent(price: number, discountPrice: number): number {
  return Math.round((1 - discountPrice / price) * 100);
}
