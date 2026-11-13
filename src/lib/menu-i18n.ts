import type { Lang } from "@/lib/types";

/** Müşteri menüsünün sabit metinleri (4 dil). */
export const MENU_TEXT = {
  tr: {
    soldOut: "Tükendi",
    searchPlaceholder: "Canın ne çekiyor?",
    noResults: "Sonuç bulunamadı.",
    noResultsHint: "Şunu mu demek istediniz?",
    empty: "Menü hazırlanıyor, birazdan burada olacak.",
    categories: "Kategoriler",
    reviewCta: "Bizi Değerlendirin",
    directions: "Yol Tarifi Al",
    poweredBy: "NaviGastro ile hazırlandı",
    menuFallbackName: "Menü",
    closeLabel: "Kapat",
    enlargeImage: "Görseli büyüt",
    backToTop: "Başa dön",
  },
  en: {
    soldOut: "Sold out",
    searchPlaceholder: "What are you craving?",
    noResults: "No results found.",
    noResultsHint: "Did you mean?",
    empty: "Menu is being prepared, check back soon.",
    categories: "Categories",
    reviewCta: "Rate Us",
    directions: "Get Directions",
    poweredBy: "Made with NaviGastro",
    menuFallbackName: "Menu",
    closeLabel: "Close",
    enlargeImage: "Enlarge image",
    backToTop: "Back to top",
  },
  ru: {
    soldOut: "Закончилось",
    searchPlaceholder: "Что вам хочется?",
    noResults: "Ничего не найдено.",
    noResultsHint: "Может быть, вы имели в виду?",
    empty: "Меню готовится, скоро будет здесь.",
    categories: "Категории",
    reviewCta: "Оцените нас",
    directions: "Проложить маршрут",
    poweredBy: "Создано с NaviGastro",
    menuFallbackName: "Меню",
    closeLabel: "Закрыть",
    enlargeImage: "Увеличить изображение",
    backToTop: "Наверх",
  },
  de: {
    soldOut: "Ausverkauft",
    searchPlaceholder: "Worauf haben Sie Lust?",
    noResults: "Keine Ergebnisse gefunden.",
    noResultsHint: "Meinten Sie?",
    empty: "Die Speisekarte wird vorbereitet, schauen Sie bald wieder vorbei.",
    categories: "Kategorien",
    reviewCta: "Bewerten Sie uns",
    directions: "Route anzeigen",
    poweredBy: "Erstellt mit NaviGastro",
    menuFallbackName: "Menü",
    closeLabel: "Schließen",
    enlargeImage: "Bild vergrößern",
    backToTop: "Nach oben",
  },
} as const;

export type MenuText = (typeof MENU_TEXT)[Lang];

export const LOCALE_MAP: Record<Lang, string> = { tr: "tr-TR", en: "en-US", ru: "ru-RU", de: "de-DE" };
