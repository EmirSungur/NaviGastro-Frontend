"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Search, SearchX, UtensilsCrossed, ArrowLeft, ChevronRight } from "lucide-react";
import type { Allergen, Category, Lang, Product, SettingsPublic, StaffMember, Tag } from "@/lib/types";
import { localizedName, localizedDescription, localizedTagName } from "@/lib/types";
import ProductDetailModal from "./ProductDetailModal";
import ImageWithSkeleton from "./ImageWithSkeleton";
import HeroBanner from "./HeroBanner";
import { useGlowDelay } from "@/lib/useGlowDelay";
import ScrollToTopButton from "./ScrollToTopButton";
import SplashScreen from "./SplashScreen";
import WelcomeBannerModal from "./WelcomeBannerModal";
import FlagIcon from "./FlagIcon";
import { getTheme, themeCssVars, surfaceTokensFromBackground } from "@/lib/themes";
import { getNameFont } from "@/lib/fonts";
import { similarity } from "@/lib/search";
import FeedbackModal from "./FeedbackModal";
import { MENU_TEXT, LOCALE_MAP } from "@/lib/menu-i18n";
import { withActivePrice } from "@/lib/pricing";
import ProductCard from "./ProductCard";
import MenuFooter from "./MenuFooter";
import CategoryCollage, { collageProducts } from "./CategoryCollage";
const UNCATEGORIZED_ID = "__uncategorized__";
const UNCATEGORIZED_CATEGORY: Category = {
  id: UNCATEGORIZED_ID,
  name: { tr: "Kategorisiz", en: "Uncategorized", ru: "Без категории", de: "Unkategorisiert" },
  imageUrl: null,
  sortOrder: Number.MAX_SAFE_INTEGER,
  isActive: true,
  isWide: false,
  autoImage: false,
  createdAt: "",
};

export default function MenuClient({
  settings,
  categories,
  products: rawProducts,
  allergens,
  tags,
  staff,
  slug,
  token,
}: {
  settings: SettingsPublic | null;
  categories: Category[];
  products: Product[];
  allergens: Allergen[];
  tags: Tag[];
  staff: StaffMember[];
  slug: string;
  token: string | null;
}) {
  const [lang, setLang] = useState<Lang>(settings?.defaultLanguage ?? "tr");
  const glowDelay = useGlowDelay();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [enteredCategory, setEnteredCategory] = useState<string | null>(null);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const allergenMap = useMemo(() => new Map(allergens.map((a) => [a.id, a])), [allergens]);
  const tagMap = useMemo(() => new Map(tags.map((t) => [t.id, t])), [tags]);

  const t = MENU_TEXT[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const currency = settings?.currency ?? "TRY";

  // Zamanlı fiyatlar (happy hour) dakikada bir yeniden değerlendirilir; sayfa açıkken de kendiliğinden devreye girer.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const products = useMemo(() => rawProducts.map((p) => withActivePrice(p, now)), [rawProducts, now]);

  const filteredProducts = useMemo(() => {
    let list = products;
    if (quickFilter) list = list.filter((p) => p.tagIds.includes(quickFilter));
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
      const keys = p.categoryIds.length > 0 ? p.categoryIds : [UNCATEGORIZED_ID];
      for (const key of keys) {
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(p);
      }
    }
    return map;
  }, [categoriesWithUncategorized, filteredProducts]);

  const visibleCategories = categoriesWithUncategorized.filter(
    (c) => (productsByCategory.get(c.id)?.length ?? 0) > 0,
  );

  // "Fotoğrafı ürünlerden oluştur" açık kategoride kart görseli, kategorideki ilk ürünlerin fotoğraflarıdır.
  const collageFor = (cat: Category) => (cat.autoImage ? collageProducts(productsByCategory.get(cat.id), cat.isWide) : []);
  const hasCardImage = (cat: Category) => collageFor(cat).length > 0 || !!cat.imageUrl;
  const headerIcon = (cat: Category) =>
    (cat.autoImage ? collageProducts(productsByCategory.get(cat.id), true)[0]?.imageUrl : null) ?? cat.imageUrl;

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
  const theme = getTheme(settings?.theme, settings?.themeCustomColor);
  const nameFont = getNameFont(settings?.nameFont);

  useEffect(() => {
    const vars = themeCssVars(theme);
    const root = document.documentElement;
    const prev: Record<string, string> = {};
    for (const [key, value] of Object.entries(vars)) {
      prev[key] = root.style.getPropertyValue(key);
      root.style.setProperty(key, String(value));
    }
    return () => {
      for (const [key, value] of Object.entries(prev)) {
        root.style.setProperty(key, value);
      }
    };
  }, [theme]);
  const cardsEnabled = settings?.categoryCards ?? false;
  const showGrid = cardsEnabled && !query.trim() && !quickFilter && !enteredCategory;
  const sectionsToRender =
    cardsEnabled && !query.trim() && !quickFilter && enteredCategory
      ? visibleCategories.filter((c) => c.id === enteredCategory)
      : visibleCategories;
  const enteredCategoryObj = enteredCategory
    ? categoriesWithUncategorized.find((c) => c.id === enteredCategory)
    : null;
  const quickFilterTags = tags
    .filter((tg) => tg.isQuickFilter)
    .filter((tg) => products.some((p) => p.tagIds.includes(tg.id)));

  function toggleQuickFilter(tagId: string) {
    setEnteredCategory(null);
    setQuickFilter((prev) => (prev === tagId ? null : tagId));
  }

  const bgStyle: React.CSSProperties = {
    ...themeCssVars(theme),
    ...(settings?.menuBgColor ? surfaceTokensFromBackground(settings.menuBgColor) : {}),
    ...(settings?.menuBgImageUrl
      ? {
          backgroundImage: `url(${settings.menuBgImageUrl})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
        }
      : {}),
  };

  return (
    <div
      className={`min-h-screen bg-background text-foreground pb-20 ${settings?.applyFontEverywhere ? nameFont.className : ""}`}
      style={bgStyle}
    >
      {theme.tech && <div className="tech-scanlines" />}
      <div className="flex justify-center px-4 pt-4">
        <div
          className={`flex rounded-full border border-border bg-card p-0.5 shadow-sm ${
            settings?.cardGlow ? "animate-border-glow" : ""
          }`}
          style={settings?.cardGlow ? { animationDelay: glowDelay } : undefined}
        >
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

      <div className="px-4 pt-4">
        <div
          className={`relative mx-auto h-52 w-full max-w-2xl overflow-hidden rounded-3xl bg-background shadow-[0_16px_36px_-14px_rgba(0,0,0,0.45)] sm:h-64 ${
            settings?.cardGlow ? "animate-border-glow" : ""
          }`}
          style={settings?.cardGlow ? { animationDelay: glowDelay } : undefined}
        >
          <HeroBanner
            images={
              settings?.coverImages && settings.coverImages.length > 0
                ? settings.coverImages
                : settings?.coverImageUrl
                  ? [settings.coverImageUrl]
                  : []
            }
            slideSeconds={settings?.coverSlideSeconds}
            cardGlow={settings?.cardGlow}
            enlargeLabel={t.enlargeImage}
            closeLabel={t.closeLabel}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12"
            style={{ background: "linear-gradient(to top, rgba(0,0,0,0.25), transparent)" }}
          />
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-5 flex max-w-2xl flex-col items-center gap-2 px-4 text-center">
        {settings?.showLogoInMenu && settings.logoUrl && (
          <Image
            src={settings.logoUrl}
            alt=""
            width={80}
            height={80}
            className={`size-20 rounded-3xl border border-transparent object-cover shadow-[var(--shadow-glow)] ${
              settings?.cardGlow ? "animate-border-glow" : ""
            }`}
            style={settings?.cardGlow ? { animationDelay: glowDelay } : undefined}
          />
        )}
        <h1
          className={`text-3xl tracking-tight accent-gradient-text ${nameFont.className} ${theme.tech ? "tech-flicker" : ""}`}
        >
          {settings?.name ?? t.menuFallbackName}
        </h1>
      </div>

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
                className={`h-11 w-full rounded-2xl border border-border bg-card pl-10 pr-4 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground focus:border-accent/50 focus:ring-2 focus:ring-accent/25 ${
                  settings?.cardGlow ? "animate-border-glow" : ""
                }`}
                style={settings?.cardGlow ? { animationDelay: glowDelay } : undefined}
              />
            </div>
          </div>

          {quickFilterTags.length > 0 && (
            <div className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
              {quickFilterTags.map((tg, idx) => (
                <button
                  key={`${tg.id}-${quickFilter === tg.id}`}
                  onClick={() => toggleQuickFilter(tg.id)}
                  style={{
                    animationDelay:
                      settings?.cardGlow && quickFilter !== tg.id
                        ? `${idx * 40}ms, ${glowDelay ?? "0ms"}`
                        : `${idx * 40}ms`,
                  }}
                  className={`chip animate-float-in ${
                    quickFilter === tg.id
                      ? "chip-active animate-chip-pop"
                      : settings?.cardGlow
                        ? "animate-border-glow"
                        : ""
                  }`}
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
              <button
                onClick={() => setEnteredCategory(null)}
                className={`chip ${settings?.cardGlow ? "animate-border-glow" : ""}`}
                style={settings?.cardGlow ? { animationDelay: glowDelay } : undefined}
              >
                <ArrowLeft size={15} className="text-accent" />{" "}
                <span className="accent-gradient-text">{t.categories}</span>
              </button>
              <span className="accent-gradient-text text-sm font-semibold">{localizedName(enteredCategoryObj, lang)}</span>
            </div>
          ) : (
            !showGrid &&
            visibleCategories.length > 0 && (
              <nav className="flex gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
                {visibleCategories.map((cat, idx) => (
                  <button
                    key={`${cat.id}-${activeCategory === cat.id}`}
                    onClick={() => scrollToCategory(cat.id)}
                    style={{
                      animationDelay:
                        settings?.cardGlow && activeCategory !== cat.id
                          ? `${idx * 40}ms, ${glowDelay ?? "0ms"}`
                          : `${idx * 40}ms`,
                    }}
                    className={`chip animate-float-in ${
                      activeCategory === cat.id
                        ? "chip-active animate-chip-pop"
                        : settings?.cardGlow
                          ? "animate-border-glow"
                          : ""
                    }`}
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
        <div
          key={`${enteredCategory ?? "all"}|${quickFilter ?? "none"}|${query.trim() ? "q" : "noq"}`}
          className={cardsEnabled && enteredCategory ? "animate-category-open" : ""}
        >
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
                onClick={() => {
                  navigator.vibrate?.(12);
                  setEnteredCategory(cat.id);
                }}
                onTouchStart={() => {}}
                style={{
                  animationDelay: settings?.cardGlow
                    ? `${idx * 40}ms, ${glowDelay ?? "0ms"}`
                    : `${idx * 40}ms`,
                }}
                className={`animate-float-in group relative flex min-h-36 flex-col items-start justify-end gap-2 overflow-hidden rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:shadow-[var(--shadow-glow)] active:scale-95 ${
                  cat.isWide ? "col-span-2" : ""
                } ${settings?.cardGlow ? "animate-border-glow" : ""}`}
              >
                {hasCardImage(cat) && (
                  <div className="absolute inset-0 overflow-hidden">
                    {collageFor(cat).length > 0 ? (
                      <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-110">
                        <CategoryCollage products={collageFor(cat)} lang={lang} />
                      </div>
                    ) : (
                      <ImageWithSkeleton
                        src={cat.imageUrl!}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 50vw, 33vw"
                        wrapperClassName="h-full w-full transition-transform duration-500 ease-out group-hover:scale-110"
                        className="object-cover"
                      />
                    )}
                    {collageFor(cat).length === 0 && (
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    )}
                  </div>
                )}
                <span
                  className={`relative flex size-10 items-center justify-center rounded-xl accent-gradient text-accent-foreground ${hasCardImage(cat) ? "hidden" : ""}`}
                >
                  <UtensilsCrossed size={18} />
                </span>
                <div className="relative flex w-full items-center justify-between gap-1">
                  <span className="overflow-hidden">
                    <span
                      style={{
                        animationDelay: `${idx * 40 + 150}ms`,
                        // Ürün fotoğraflı kartta zemin temaya göre açık/koyu olur: başlık düz, okunaklı bir renkte.
                        ...(collageFor(cat).length > 0
                          ? { backgroundImage: "none", WebkitTextFillColor: "color-mix(in srgb, var(--accent) 55%, var(--foreground))" }
                          : {}),
                      }}
                      className={`animate-name-reveal block accent-gradient-text font-semibold leading-snug ${hasCardImage(cat) && collageFor(cat).length === 0 ? "drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" : ""}`}
                    >
                      {localizedName(cat, lang)}
                    </span>
                  </span>
                  <ChevronRight
                    size={16}
                    className={`shrink-0 transition-transform duration-300 group-hover:translate-x-1 ${collageFor(cat).length > 0 ? "text-foreground/70" : hasCardImage(cat) ? "text-white/80" : "text-muted-foreground"}`}
                  />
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
                {headerIcon(cat) ? (
                  <ImageWithSkeleton
                    src={headerIcon(cat)!}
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
                {productsByCategory.get(cat.id)!.map((p) => (
                  <ProductCard
                    key={p.id}
                    p={p}
                    soldOutText={t.soldOut}
                    lang={lang}
                   
                    currency={currency}
                    cardGlow={settings?.cardGlow}
                    glowDelay={glowDelay}
                    allergenMap={allergenMap}
                    tagMap={tagMap}
                    onSelect={setSelectedProduct}
                  />
                ))}
              </div>
            </section>
          ))
        )}
        </div>

        <MenuFooter settings={settings} t={t} glowDelay={glowDelay} onOpenFeedback={() => setFeedbackOpen(true)} />
      </main>

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          lang={lang}
          currency={currency}
          allergens={allergens}
          tags={tags}
          cardGlow={settings?.cardGlow}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      {feedbackOpen && (
        <FeedbackModal slug={slug} token={token} staff={staff} reasons={settings?.feedbackReasons ?? []} cardGlow={settings?.cardGlow} lang={lang} onClose={() => setFeedbackOpen(false)} />
      )}

      <ScrollToTopButton label={t.backToTop} />

      <SplashScreen
        name={settings?.name ?? t.menuFallbackName}
        logoUrl={settings?.logoUrl ?? null}
        durationMs={settings?.splashDurationMs}
        nameFontClassName={nameFont.className}
      />

      <WelcomeBannerModal
        images={settings?.welcomeImages ?? []}
        slideSeconds={settings?.welcomeSlideSeconds}
        showAfterMs={(settings?.splashDurationMs ?? 800) + 300}
        closeLabel={t.closeLabel}
      />
    </div>
  );
}
