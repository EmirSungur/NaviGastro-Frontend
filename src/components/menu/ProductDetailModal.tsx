"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X, UtensilsCrossed } from "lucide-react";
import type { Allergen, Lang, Product, Tag } from "@/lib/types";
import {
  localizedName,
  localizedDescription,
  localizedIngredients,
  localizedAllergenName,
  localizedTagName,
} from "@/lib/types";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { discountPercent } from "@/lib/currency";
import { useGlowDelay } from "@/lib/useGlowDelay";

import { MENU_TEXT } from "@/lib/menu-i18n";
const LOCALE_MAP: Record<Lang, string> = { tr: "tr-TR", en: "en-US", ru: "ru-RU", de: "de-DE" };
const INGREDIENTS_LABEL: Record<Lang, string> = {
  tr: "İçindekiler",
  en: "Ingredients",
  ru: "Состав",
  de: "Zutaten",
};
const ALLERGENS_LABEL: Record<Lang, string> = {
  tr: "Alerjenler",
  en: "Allergens",
  ru: "Аллергены",
  de: "Allergene",
};
const TAGS_LABEL: Record<Lang, string> = {
  tr: "Etiketler",
  en: "Tags",
  ru: "Теги",
  de: "Etiketten",
};
const CLOSE_LABEL: Record<Lang, string> = {
  tr: "Kapat",
  en: "Close",
  ru: "Закрыть",
  de: "Schließen",
};
const NUTRITION_LABELS = {
  calories: { tr: "Kalori", en: "Calories", ru: "Калории", de: "Kalorien" },
  protein: { tr: "Protein", en: "Protein", ru: "Белки", de: "Eiweiß" },
  carbs: { tr: "Karbonhidrat", en: "Carbs", ru: "Углеводы", de: "Kohlenhydrate" },
  fat: { tr: "Yağ", en: "Fat", ru: "Жиры", de: "Fett" },
} as const satisfies Record<string, Record<Lang, string>>;

export default function ProductDetailModal({
  product,
  lang,
  currency,
  allergens,
  tags,
  cardGlow,
  onClose,
}: {
  product: Product;
  lang: Lang;
  currency: string;
  allergens: Allergen[];
  tags: Tag[];
  cardGlow?: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);
  const glowDelay = useGlowDelay();

  const images = [product.imageUrl, ...product.galleryUrls].filter((url): url is string => !!url);
  const [activeImage, setActiveImage] = useState(0);

  function scrollToImage(index: number) {
    const el = galleryRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  }

  function handleGalleryScroll() {
    const el = galleryRef.current;
    if (!el || el.clientWidth === 0) return;
    setActiveImage(Math.round(el.scrollLeft / el.clientWidth));
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    const scrollY = window.scrollY;
    const { body, documentElement: html } = document;
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      body.style.position = "";
      body.style.top = "";
      body.style.left = "";
      body.style.right = "";
      body.style.overflow = "";
      html.style.overflow = "";
      window.scrollTo(0, scrollY);
    };
  }, [onClose]);

  const name = localizedName(product, lang);
  const description = localizedDescription(product, lang);
  const ingredients = localizedIngredients(product, lang);
  const productAllergens = product.allergenIds
    .map((id) => allergens.find((a) => a.id === id))
    .filter((a): a is Allergen => !!a);
  const productTags = product.tagIds
    .map((id) => tags.find((tg) => tg.id === id))
    .filter((tg): tg is Tag => !!tg);
  const symbol = currency === "TRY" ? "₺" : currency;
  const hasDiscount = product.discountPrice != null && product.discountPrice < product.price;
  const formatAmount = (amount: number) =>
    amount.toLocaleString(LOCALE_MAP[lang], {
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
  const priceValue = formatAmount(hasDiscount ? product.discountPrice! : product.price);

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={name}
        className={`animate-float-in flex max-h-[80dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[0_20px_50px_-16px_rgba(0,0,0,0.5)] outline-none [@media(max-height:500px)_and_(orientation:landscape)]:h-[92dvh] [@media(max-height:500px)_and_(orientation:landscape)]:max-h-[92dvh] [@media(max-height:500px)_and_(orientation:landscape)]:max-w-2xl [@media(max-height:500px)_and_(orientation:landscape)]:flex-row ${
          cardGlow ? "animate-border-glow" : ""
        }`}
        style={cardGlow ? { animationDelay: `0ms, ${glowDelay ?? "0ms"}` } : undefined}
      >
        <div className="relative h-64 w-full shrink-0 bg-muted [@media(max-height:500px)_and_(orientation:landscape)]:h-full [@media(max-height:500px)_and_(orientation:landscape)]:w-[42%]">
          {images.length > 0 ? (
            <div
              ref={galleryRef}
              onScroll={handleGalleryScroll}
              className="scrollbar-none flex h-full w-full snap-x snap-mandatory overflow-x-auto"
            >
              {images.map((url, i) => (
                <div key={url} className="relative h-full w-full shrink-0 snap-center">
                  <Image
                    src={url}
                    alt={i === 0 ? name : ""}
                    fill
                    sizes="(max-width: 640px) 100vw, 512px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <UtensilsCrossed size={40} />
            </div>
          )}
          {images.length > 1 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((url, i) => (
                <button
                  key={url}
                  onClick={() => scrollToImage(i)}
                  aria-label={`${i + 1}`}
                  className={`pointer-events-auto h-1.5 rounded-full transition-all ${
                    i === activeImage ? "w-4 bg-white" : "w-1.5 bg-white/50"
                  }`}
                />
              ))}
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          {hasDiscount && (
            <span className="animate-discount-pulse absolute left-3 top-3 rounded-full bg-gradient-to-br from-red-500 to-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
              -%{discountPercent(product.price, product.discountPrice!)}
            </span>
          )}
          {product.isSoldOut && (
            <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">{MENU_TEXT[lang].soldOut}</span>
          )}
          <button
            onClick={onClose}
            aria-label={CLOSE_LABEL[lang]}
            className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full border border-accent/40 bg-black/40 text-white backdrop-blur"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-bold leading-snug">{name}</h2>
            <span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              {hasDiscount && (
                <span className="price-was accent-gradient-text whitespace-nowrap rounded-full px-2.5 py-1 text-lg font-bold">
                  {formatAmount(product.price)} {symbol}
                </span>
              )}
              <span
                className={`whitespace-nowrap rounded-full px-2.5 py-1 text-lg font-bold ${
                  hasDiscount ? "bg-gradient-to-br from-red-500 to-rose-600 text-white" : "accent-gradient-text"
                }`}
              >
                {priceValue} {symbol}
              </span>
            </span>
          </div>

          {description && <p className="mt-3 leading-relaxed text-muted-foreground">{description}</p>}

          {(product.calories != null || product.proteinG != null || product.carbsG != null || product.fatG != null) && (
            <div className="mt-4 grid grid-cols-4 gap-2">
              {product.calories != null && (
                <div className="flex flex-col items-center gap-0.5 rounded-xl border border-border bg-muted py-2">
                  <span className="text-sm font-bold">{product.calories}</span>
                  <span className="text-[11px] text-muted-foreground">{NUTRITION_LABELS.calories[lang]}</span>
                </div>
              )}
              {product.proteinG != null && (
                <div className="flex flex-col items-center gap-0.5 rounded-xl border border-border bg-muted py-2">
                  <span className="text-sm font-bold">{product.proteinG}g</span>
                  <span className="text-[11px] text-muted-foreground">{NUTRITION_LABELS.protein[lang]}</span>
                </div>
              )}
              {product.carbsG != null && (
                <div className="flex flex-col items-center gap-0.5 rounded-xl border border-border bg-muted py-2">
                  <span className="text-sm font-bold">{product.carbsG}g</span>
                  <span className="text-[11px] text-muted-foreground">{NUTRITION_LABELS.carbs[lang]}</span>
                </div>
              )}
              {product.fatG != null && (
                <div className="flex flex-col items-center gap-0.5 rounded-xl border border-border bg-muted py-2">
                  <span className="text-sm font-bold">{product.fatG}g</span>
                  <span className="text-[11px] text-muted-foreground">{NUTRITION_LABELS.fat[lang]}</span>
                </div>
              )}
            </div>
          )}

          {ingredients && (
            <div className="mt-4 rounded-xl border border-border bg-muted p-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {INGREDIENTS_LABEL[lang]}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">{ingredients}</p>
            </div>
          )}

          {productAllergens.length > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {ALLERGENS_LABEL[lang]}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {productAllergens.map((a) => (
                  <span
                    key={a.id}
                    className="flex max-w-full items-center gap-1.5 truncate rounded-full px-2.5 py-1 text-sm font-medium"
                    style={{ background: `${a.color}22`, color: a.color }}
                  >
                    <span className="size-2 rounded-full" style={{ background: a.color }} />
                    {localizedAllergenName(a, lang)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {productTags.length > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {TAGS_LABEL[lang]}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {productTags.map((tg) => (
                  <span
                    key={tg.id}
                    className="max-w-full truncate rounded-full px-2.5 py-1 text-sm font-medium"
                    style={{ background: `${tg.color}22`, color: tg.color }}
                  >
                    {tg.emoji} {localizedTagName(tg, lang)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
