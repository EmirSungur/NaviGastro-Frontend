import { UtensilsCrossed, Flame } from "lucide-react";
import { localizedName, localizedDescription, localizedAllergenName, localizedTagName } from "@/lib/types";
import ImageWithSkeleton from "./ImageWithSkeleton";
import RevealOnScroll from "./RevealOnScroll";
import { formatPrice, discountPercent } from "@/lib/currency";
import type { Allergen, Product, Tag, Lang } from "@/lib/types";
import type { useGlowDelay } from "@/lib/useGlowDelay";

interface ProductCardProps {
  soldOutText: string;
  p: Product;
  lang: Lang;
  currency: string;
  cardGlow: boolean | undefined;
  glowDelay: ReturnType<typeof useGlowDelay>;
  allergenMap: Map<string, Allergen>;
  tagMap: Map<string, Tag>;
  onSelect: (p: Product) => void;
}

/** Menüdeki tek ürün kartı: görsel, ad, açıklama, fiyat, etiket ve alerjenler. */
export default function ProductCard({ p, lang, soldOutText, currency, cardGlow, glowDelay, allergenMap, tagMap, onSelect }: ProductCardProps) {
  return (
    <RevealOnScroll>
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(p)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(p);
        }
      }}
      onTouchStart={() => {}}
      style={cardGlow ? { animationDelay: glowDelay } : undefined}
      className={`group flex cursor-pointer gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:bg-card-hover hover:shadow-[var(--shadow-glow)] focus-visible:outline-2 focus-visible:outline-accent active:scale-[0.98] ${
        cardGlow ? "animate-border-glow" : ""
      } ${p.isSoldOut ? "opacity-60" : ""}`}
    >
      <div className="relative shrink-0 self-start">
        {p.imageUrl ? (
          <ImageWithSkeleton
            src={p.imageUrl}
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
        {p.isSoldOut && (
          <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/55">
            <span className="rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">{soldOutText}</span>
          </div>
        )}
        {p.discountPrice != null && p.discountPrice < p.price && (
          <span className="animate-discount-pulse absolute -left-1.5 -top-1.5 rounded-full bg-gradient-to-br from-red-500 to-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
            -%{discountPercent(p.price, p.discountPrice)}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 flex-1 truncate font-semibold leading-snug">
            {localizedName(p, lang)}
          </h3>
          {(() => {
            const hasDiscount = p.discountPrice != null && p.discountPrice < p.price;
            const priceText = formatPrice(hasDiscount ? p.discountPrice! : p.price, currency, lang);
            const wasText = formatPrice(p.price, currency, lang);
            const sizeClass = priceText.length > 7 ? "text-xs" : priceText.length > 5 ? "text-sm" : "";
            return (
              <span className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                {hasDiscount && (
                  <span
                    className={`price-was accent-gradient-text whitespace-nowrap rounded-full px-2 py-0.5 font-bold ${sizeClass}`}
                  >
                    {wasText}
                  </span>
                )}
                <span
                  className={`whitespace-nowrap rounded-full px-2 py-0.5 font-bold ${
                    hasDiscount
                      ? "bg-gradient-to-br from-red-500 to-rose-600 text-white"
                      : "accent-gradient-text bg-muted"
                  } ${sizeClass}`}
                >
                  {priceText}
                </span>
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
        {p.tagIds.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center gap-1 pt-1.5">
            {p.tagIds.map((id) => {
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
        {p.allergenIds.length > 0 && (
          <div className={`flex flex-wrap gap-1 ${p.tagIds.length > 0 ? "mt-1.5 border-t border-border/60 pt-1.5" : "mt-auto pt-1.5"}`}>
            {p.allergenIds.map((id) => {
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
    </RevealOnScroll>
  );
}
