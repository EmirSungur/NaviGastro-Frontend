"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Search, SearchX, UtensilsCrossed, ArrowLeft, ChevronRight, Star, Phone, MapPin, Flame } from "lucide-react";
import BrandIcon from "@/components/shared/BrandIcon";
import type { Allergen, Category, Lang, Product, Settings, Tag } from "@/lib/types";
import { localizedName, localizedDescription, localizedAllergenName, localizedTagName } from "@/lib/types";
import ProductDetailModal from "./ProductDetailModal";
import ImageWithSkeleton from "./ImageWithSkeleton";
import HeroBanner from "./HeroBanner";
import ScrollToTopButton from "./ScrollToTopButton";
import SplashScreen from "./SplashScreen";
import FlagIcon from "./FlagIcon";
import { getTheme, themeCssVars, surfaceTokensFromBackground } from "@/lib/themes";
import { getNameFont } from "@/lib/fonts";
import { similarity } from "@/lib/search";
import { formatPrice } from "@/lib/currency";

const T = {
  tr: {
    searchPlaceholder: "Canın ne çekiyor?",
    noResults: "Sonuç bulunamadı.",
    noResultsHint: "Şunu mu demek istediniz?",
    empty: "Menü hazırlanıyor, birazdan burada olacak.",
    categories: "Kategoriler",
    reviewCta: "Bizi Değerlendirin",
    directions: "Yol Tarifi Al",
    poweredBy: "NaviGastro ile hazırlandı",
  },
  en: {
    searchPlaceholder: "What are you craving?",
    noResults: "No results found.",
    noResultsHint: "Did you mean?",
    empty: "Menu is being prepared, check back soon.",
    categories: "Categories",
    reviewCta: "Rate Us",
    directions: "Get Directions",
    poweredBy: "Made with NaviGastro",
  },
  ru: {
    searchPlaceholder: "Что вам хочется?",
    noResults: "Ничего не найдено.",
    noResultsHint: "Может быть, вы имели в виду?",
    empty: "Меню готовится, скоро будет здесь.",
    categories: "Категории",
    reviewCta: "Оцените нас",
    directions: "Проложить маршрут",
    poweredBy: "Создано с NaviGastro",
  },
  de: {
    searchPlaceholder: "Worauf haben Sie Lust?",
    noResults: "Keine Ergebnisse gefunden.",
    noResultsHint: "Meinten Sie?",
    empty: "Die Speisekarte wird vorbereitet, schauen Sie bald wieder vorbei.",
    categories: "Kategorien",
    reviewCta: "Bewerten Sie uns",
    directions: "Route anzeigen",
    poweredBy: "Erstellt mit NaviGastro",
  },
} as const;

const LOCALE_MAP: Record<Lang, string> = { tr: "tr-TR", en: "en-US", ru: "ru-RU", de: "de-DE" };

const UNCATEGORIZED_ID = "__uncategorized__";
const UNCATEGORIZED_CATEGORY: Category = {
  id: UNCATEGORIZED_ID,
  name: { tr: "Kategorisiz", en: "Uncategorized", ru: "Без категории", de: "Unkategorisiert" },
  image_url: null,
  sort_order: Number.MAX_SAFE_INTEGER,
  is_active: true,
  created_at: "",
};

export default function MenuClient({
  settings,
  categories,
  products,
  allergens,
  tags,
}: {
  settings: Settings | null;
  categories: Category[];
  products: Product[];
  allergens: Allergen[];
  tags: Tag[];
}) {
  const [lang, setLang] = useState<Lang>(settings?.default_language ?? "tr");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [enteredCategory, setEnteredCategory] = useState<string | null>(null);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const allergenMap = useMemo(() => new Map(allergens.map((a) => [a.id, a])), [allergens]);
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const t = T[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const currency = settings?.currency ?? "TRY";

  const filteredProducts = useMemo(() => {
    let list = products;
    if (quickFilter) list = list.filter((p) => p.tag_ids.includes(quickFilter));
    if (query.trim()) {
      const locale = LOCALE_MAP[lang];
      const q = query.trim().toLocaleLowerCase(locale);
      list = list.filter((p) => {
        const name = localizedName(p, lang).toLocaleLowerCase(locale);
        const desc = (localizedDescription(p, lang) ?? "").toLocaleLowerCase(locale);
        return name.includes(q) || desc.includes(q);
      });
    }
    return list;
  }, [products, query, lang, quickFilter]);

  const categoriesWithUncategorized = useMemo(() => [...categories, UNCATEGORIZED_CATEGORY], [categories]);

  const productsByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const cat of categoriesWithUncategorized) map.set(cat.id, []);
    for (const p of filteredProducts) {
      const key = p.category_id ?? UNCATEGORIZED_ID;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return map;
  }, [categoriesWithUncategorized, filteredProducts]);

  const visibleCategories = categoriesWithUncategorized.filter(
    (c) => (productsByCategory.get(c.id)?.length ?? 0) > 0,
  );

  const searchSuggestions = useMemo(() => {
    if (!query.trim() || filteredProducts.length > 0) return [];
    return products
      .map((p) => {
        const name = localizedName(p, lang);
        return { name, score: similarity(query, name) };
      })
      .filter((s) => s.score > 0.15)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [query, filteredProducts, products, lang]);

  function scrollToCategory(id: string) {
    setActiveCategory(id);
    const el = sectionRefs.current[id];
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 132;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }

  const isEmpty = categories.length === 0 && products.length === 0;
  const theme = getTheme(settings?.theme, settings?.theme_custom_color);
  const nameFont = getNameFont(settings?.name_font);
  const cardsEnabled = settings?.category_cards ?? false;
  const showGrid = cardsEnabled && !query.trim() && !quickFilter && !enteredCategory;
  const sectionsToRender =
    cardsEnabled && !query.trim() && !quickFilter && enteredCategory
      ? visibleCategories.filter((c) => c.id === enteredCategory)
      : visibleCategories;
  const enteredCategoryObj = enteredCategory
    ? categoriesWithUncategorized.find((c) => c.id === enteredCategory)
    : null;
  const quickFilterTags = tags
    .filter((tg) => tg.is_quick_filter)
    .filter((tg) => products.some((p) => p.tag_ids.includes(tg.id)));

  function toggleQuickFilter(tagId: string) {
    setEnteredCategory(null);
    setQuickFilter((prev) => (prev === tagId ? null : tagId));
  }

  const bgStyle: React.CSSProperties = {
    ...themeCssVars(theme),
    ...(settings?.menu_bg_color ? surfaceTokensFromBackground(settings.menu_bg_color) : {}),
    ...(settings?.menu_bg_image_url
      ? {
          backgroundImage: `url(${settings.menu_bg_image_url})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
        }
      : {}),
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-20" style={bgStyle}>
      {theme.tech && <div className="tech-scanlines" />}
      {/* Language switcher, centered above the banner so it never blocks the image */}
      <div className="flex justify-center px-4 pt-4">
        <div className="flex rounded-full border border-border bg-card p-0.5 shadow-sm">
          {(["tr", "en", "ru", "de"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              aria-label={l}
              className={`flex size-8 items-center justify-center rounded-full p-1.5 transition-transform ${lang === l ? "accent-gradient scale-105 shadow-[var(--shadow-glow)]" : "opacity-70 hover:opacity-100"}`}
            >
              <FlagIcon lang={l} className="size-full" />
            </button>
          ))}
        </div>
      </div>

      {/* Hero */}
      <div className="px-4 pt-4">
        <div
          className="relative mx-auto h-52 w-full max-w-2xl overflow-hidden rounded-3xl bg-background shadow-[0_16px_36px_-14px_rgba(0,0,0,0.45)] sm:h-64"
          style={{ transform: "translateZ(0)" }}
        >
          <HeroBanner
            images={
              settings?.cover_images && settings.cover_images.length > 0
                ? settings.cover_images
                : settings?.cover_image_url
                  ? [settings.cover_image_url]
                  : []
            }
            slideSeconds={settings?.cover_slide_seconds}
          />
          {/* Faint bottom scrim, just enough for the slide dots to stay legible */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12"
            style={{ background: "linear-gradient(to top, rgba(0,0,0,0.25), transparent)" }}
          />
        </div>
      </div>

      {/* Header identity */}
      <div className="relative z-10 mx-auto mt-5 flex max-w-2xl flex-col items-center px-4 text-center">
        <h1
          className={`text-2xl tracking-tight accent-gradient-text ${theme.tech ? "tech-flicker" : ""}`}
          style={{
            fontFamily: nameFont.family,
            fontWeight: nameFont.weight ?? "700",
            fontStyle: nameFont.style ?? "normal",
          }}
        >
          {settings?.name ?? "Menü"}
        </h1>
      </div>

      {/* Sticky search + category nav */}
      <div className="sticky top-0 z-20 mt-5 glass border-b border-border">
        <div className="mx-auto max-w-2xl">
          <div className="px-4 pt-3 pb-3">
            <div className="group relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="h-11 w-full rounded-2xl border border-border bg-card pl-10 pr-4 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground focus:border-accent/50 focus:ring-2 focus:ring-accent/25"
              />
            </div>
          </div>

          {quickFilterTags.length > 0 && (
            <div className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
              {quickFilterTags.map((tg) => (
                <button
                  key={tg.id}
                  onClick={() => toggleQuickFilter(tg.id)}
                  className={`chip ${quickFilter === tg.id ? "chip-active" : ""}`}
                >
                  {tg.emoji}{" "}
                  <span className={quickFilter === tg.id ? "" : "accent-gradient-text"}>
                    {localizedTagName(tg, lang)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {!showGrid && cardsEnabled && !query.trim() && !quickFilter && enteredCategoryObj ? (
            <div className="flex items-center gap-2.5 px-4 pb-3">
              <button onClick={() => setEnteredCategory(null)} className="chip">
                <ArrowLeft size={15} /> {t.categories}
              </button>
              <span className="text-sm font-semibold">{localizedName(enteredCategoryObj, lang)}</span>
            </div>
          ) : (
            !showGrid &&
            visibleCategories.length > 0 && (
              <nav className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
                {visibleCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => scrollToCategory(cat.id)}
                    className={`chip ${activeCategory === cat.id ? "chip-active" : ""}`}
                  >
                    <span className={activeCategory === cat.id ? "" : "accent-gradient-text"}>
                      {localizedName(cat, lang)}
                    </span>
                  </button>
                ))}
              </nav>
            )
          )}
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-4">
        <div key={`${enteredCategory ?? "all"}|${quickFilter ?? "none"}|${query.trim() ? "q" : "noq"}`}>
        {isEmpty ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UtensilsCrossed size={24} />
            </span>
            <p className="text-muted-foreground">{t.empty}</p>
          </div>
        ) : visibleCategories.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <span className="mb-3 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <SearchX size={24} />
            </span>
            <p className="text-muted-foreground">{t.noResults}</p>
            {searchSuggestions.length > 0 && (
              <div className="mt-4 flex flex-col items-center gap-2">
                <p className="text-xs text-muted-foreground">{t.noResultsHint}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {searchSuggestions.map((s) => (
                    <button key={s.name} onClick={() => setQuery(s.name)} className="chip">
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : showGrid ? (
          <div className="grid grid-cols-2 gap-3 pt-6 sm:grid-cols-3">
            {visibleCategories.map((cat, idx) => (
              <button
                key={cat.id}
                onClick={() => setEnteredCategory(cat.id)}
                style={{ animationDelay: `${idx * 40}ms` }}
                className="animate-float-in group relative flex min-h-36 flex-col items-start justify-end gap-2 overflow-hidden rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-[var(--shadow-glow)]"
              >
                {cat.image_url && (
                  <div className="absolute inset-0">
                    <ImageWithSkeleton
                      src={cat.image_url}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 50vw, 33vw"
                      wrapperClassName="h-full w-full"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  </div>
                )}
                <span
                  className={`relative flex size-10 items-center justify-center rounded-xl accent-gradient text-accent-foreground ${cat.image_url ? "hidden" : ""}`}
                >
                  <UtensilsCrossed size={18} />
                </span>
                <div className="relative flex w-full items-center justify-between gap-1">
                  <span
                    className={`accent-gradient-text font-semibold leading-snug ${cat.image_url ? "drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" : ""}`}
                  >
                    {localizedName(cat, lang)}
                  </span>
                  <ChevronRight size={16} className={`shrink-0 ${cat.image_url ? "text-white/80" : "text-muted-foreground"}`} />
                </div>
              </button>
            ))}
          </div>
        ) : (
          sectionsToRender.map((cat) => (
            <section
              key={cat.id}
              ref={(el) => {
                sectionRefs.current[cat.id] = el;
              }}
              className="pt-7"
            >
              <h2 className="mb-4 flex items-center gap-3 text-xl font-bold tracking-tight">
                {cat.image_url ? (
                  <ImageWithSkeleton
                    src={cat.image_url}
                    alt=""
                    width={36}
                    height={36}
                    wrapperClassName="size-9 shrink-0 rounded-xl border border-border shadow-sm"
                    className="size-9 object-cover"
                  />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl accent-gradient text-accent-foreground shadow-[var(--shadow-glow)]">
                    <UtensilsCrossed size={16} />
                  </span>
                )}
                <span className="accent-gradient-text truncate">{localizedName(cat, lang)}</span>
              </h2>
              <div className="flex flex-col gap-3">
                {productsByCategory.get(cat.id)!.map((p, idx) => (
                  <article
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedProduct(p)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedProduct(p);
                      }
                    }}
                    style={{ animationDelay: `${idx * 40}ms` }}
                    className="animate-float-in group flex cursor-pointer gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:bg-card-hover hover:shadow-[var(--shadow-glow)] focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {p.image_url ? (
                      <ImageWithSkeleton
                        src={p.image_url}
                        alt={localizedName(p, lang)}
                        fill
                        sizes="72px"
                        wrapperClassName="size-18 shrink-0 rounded-xl shadow-sm"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex size-18 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                        <UtensilsCrossed size={18} />
                      </div>
                    )}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="min-w-0 flex-1 truncate font-semibold leading-snug">
                          {localizedName(p, lang)}
                        </h3>
                        {(() => {
                          const priceText = formatPrice(p.price, currency, lang);
                          return (
                            <span
                              className={`accent-gradient-text shrink-0 whitespace-nowrap rounded-full bg-muted px-2 py-0.5 font-bold ${
                                priceText.length > 7 ? "text-xs" : priceText.length > 5 ? "text-sm" : ""
                              }`}
                            >
                              {priceText}
                            </span>
                          );
                        })()}
                      </div>
                      {localizedDescription(p, lang) && (
                        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                          {localizedDescription(p, lang)}
                        </p>
                      )}
                      {p.calories != null && (
                        <span className="mt-1 flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground">
                          <Flame size={12} />
                          {p.calories} kcal
                        </span>
                      )}
                      {p.tag_ids.length > 0 && (
                        <div className="mt-auto flex flex-wrap items-center gap-1 pt-1.5">
                          {p.tag_ids.map((id) => {
                            const tg = tagMap.get(id);
                            if (!tg) return null;
                            return (
                              <span
                                key={id}
                                className="max-w-full truncate rounded-md px-1.5 py-0.5 text-xs font-medium"
                                style={{ background: `${tg.color}22`, color: tg.color }}
                              >
                                {tg.emoji} {localizedTagName(tg, lang)}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {p.allergen_ids.length > 0 && (
                        <div className={`flex flex-wrap gap-1 ${p.tag_ids.length > 0 ? "mt-1.5 border-t border-border/60 pt-1.5" : "mt-auto pt-1.5"}`}>
                          {p.allergen_ids.map((id) => {
                            const a = allergenMap.get(id);
                            if (!a) return null;
                            return (
                              <span
                                key={id}
                                className="max-w-full truncate rounded-md px-1.5 py-0.5 text-xs font-medium"
                                style={{ background: `${a.color}22`, color: a.color }}
                              >
                                {localizedAllergenName(a, lang)}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))
        )}
        </div>

        <footer className="mt-12 flex flex-col items-center gap-5 pb-4 text-center">
          {(settings?.google_review_url ||
            settings?.instagram_url ||
            settings?.tiktok_url ||
            settings?.x_url ||
            settings?.facebook_url ||
            settings?.contact_phone ||
            settings?.contact_phone_2 ||
            settings?.contact_address ||
            settings?.location_url) && (
            <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow duration-300 hover:shadow-[var(--shadow-glow)]">
              {settings?.google_review_url && (
                <a
                  href={settings.google_review_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-full accent-gradient px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)] transition-transform hover:scale-[1.03]"
                >
                  <Star size={15} />
                  {t.reviewCta}
                </a>
              )}

              {(settings?.instagram_url || settings?.tiktok_url || settings?.x_url || settings?.facebook_url) && (
                <div className="flex items-center justify-center gap-3">
                  {settings?.instagram_url && (
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                    >
                      <BrandIcon name="instagram" />
                    </a>
                  )}
                  {settings?.tiktok_url && (
                    <a
                      href={settings.tiktok_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="TikTok"
                      className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                    >
                      <BrandIcon name="tiktok" />
                    </a>
                  )}
                  {settings?.x_url && (
                    <a
                      href={settings.x_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="X"
                      className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                    >
                      <BrandIcon name="x" />
                    </a>
                  )}
                  {settings?.facebook_url && (
                    <a
                      href={settings.facebook_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Facebook"
                      className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                    >
                      <BrandIcon name="facebook" />
                    </a>
                  )}
                </div>
              )}

              {(settings?.contact_phone ||
                settings?.contact_phone_2 ||
                settings?.contact_address ||
                settings?.location_url) && (
                <div
                  className={`flex w-full flex-col gap-0.5 ${
                    settings?.google_review_url ||
                    settings?.instagram_url ||
                    settings?.tiktok_url ||
                    settings?.x_url ||
                    settings?.facebook_url
                      ? "border-t border-border pt-5"
                      : ""
                  }`}
                >
                  {settings?.contact_phone && (
                    <a
                      href={`tel:${settings.contact_phone}`}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-1 text-sm font-medium transition-colors hover:bg-muted"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-accent">
                        <Phone size={13} />
                      </span>
                      {settings.contact_phone}
                    </a>
                  )}
                  {settings?.contact_phone_2 && (
                    <a
                      href={`tel:${settings.contact_phone_2}`}
                      className="flex items-center gap-2.5 rounded-xl px-2 py-1 text-sm font-medium transition-colors hover:bg-muted"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-accent">
                        <Phone size={13} />
                      </span>
                      {settings.contact_phone_2}
                    </a>
                  )}
                  {settings?.contact_address && (
                    <div className="flex items-center gap-2.5 px-2 py-1 text-left text-sm text-muted-foreground">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-accent">
                        <MapPin size={13} />
                      </span>
                      {settings.contact_address}
                    </div>
                  )}
                  {settings?.location_url && (
                    <a
                      href={settings.location_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 flex items-center justify-center gap-2 rounded-xl border border-accent/40 px-4 py-2 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
                    >
                      <MapPin size={15} />
                      {t.directions}
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Image src="/brand-logo.png" alt="" width={14} height={14} className="size-3.5 rounded-full object-cover" />
            {t.poweredBy}
          </span>
        </footer>
      </main>

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          lang={lang}
          currency={currency}
          allergens={allergens}
          tags={tags}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      <ScrollToTopButton />

      <SplashScreen
        name={settings?.name ?? "Menü"}
        logoUrl={settings?.logo_url ?? null}
        durationMs={settings?.splash_duration_ms}
      />
    </div>
  );
}
