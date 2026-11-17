import Image from "next/image";
import { discountPercent } from "@/lib/currency";
import { localizedName } from "@/lib/types";
import type { Lang, Product } from "@/lib/types";

/** Kartta en fazla kaç ürün fotoğrafı gösterilir: duble kartta 3, normal kartta yer dar olduğundan 2. */
export function collageLimit(isWide: boolean): number {
  return isWide ? 3 : 2;
}

/** Kategorideki fotoğrafı olan ilk ürünler (sıra: ürün sırası). Fotoğraflı ürün yoksa boş döner. */
export function collageProducts(products: Product[] | undefined, isWide: boolean): Product[] {
  return (products ?? []).filter((p) => !!p.imageUrl).slice(0, collageLimit(isWide));
}

// Ürün sayısına göre daire boyutu (kart yüksekliğinin %'si) ve merkezinin yatay konumu (kart genişliğinin %'si).
const LAYOUT: Record<number, { size: number; x: number }[]> = {
  1: [{ size: 72, x: 50 }],
  2: [
    { size: 64, x: 35 },
    { size: 64, x: 65 },
  ],
  3: [
    { size: 58, x: 22 },
    { size: 70, x: 50 },
    { size: 58, x: 78 },
  ],
};

/**
 * Kategori kartının arka planı: kategorideki ilk ürünlerin fotoğrafları yuvarlak çerçevede, simetrik dizilir.
 * Ürünler değiştikçe kendiliğinden değişir; indirimli ürünün üzerinde -%X rozeti görünür.
 */
export default function CategoryCollage({ products, lang }: { products: Product[]; lang: Lang }) {
  const slots = LAYOUT[Math.min(3, Math.max(1, products.length))];
  // 3 üründe ilk ürün ortada (büyük, önde), ikinci solda, üçüncü sağda durur.
  const slotOrder = products.length === 3 ? [1, 0, 2] : products.map((_, i) => i);
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(75% 100% at 50% 40%, color-mix(in srgb, var(--accent) 38%, transparent), transparent 72%), linear-gradient(135deg, color-mix(in srgb, var(--accent) 14%, var(--card)), var(--card) 70%)",
      }}
    >
      <div
        className="absolute inset-0 opacity-70"
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 40%, color-mix(in srgb, var(--accent) 16%, transparent) 0 6deg, transparent 6deg 18deg)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(to top, color-mix(in srgb, var(--card) 90%, transparent), transparent 55%)" }}
      />
      {products.map((p, i) => {
        const slot = slots[slotOrder[i]];
        const isCenter = products.length === 3 && slotOrder[i] === 1;
        const hasDiscount = p.discountPrice != null && p.discountPrice < p.price;
        return (
          <div
            key={p.id}
            className="absolute"
            style={{
              left: `${slot.x}%`,
              top: "40%",
              height: `${slot.size}%`,
              aspectRatio: "1",
              transform: "translate(-50%, -50%)",
              zIndex: isCenter ? 2 : 1,
            }}
          >
            <div
              className="relative size-full overflow-hidden rounded-full shadow-[0_8px_20px_rgba(0,0,0,0.55)] ring-[3px]"
              style={{ "--tw-ring-color": "color-mix(in srgb, var(--accent) 55%, #fff)" } as React.CSSProperties}
            >
              <Image
                src={p.imageUrl!}
                alt={localizedName(p, lang)}
                fill
                sizes="(max-width: 640px) 40vw, 200px"
                className="object-cover"
              />
            </div>
            {hasDiscount && (
              <span className="absolute -right-1 -top-1 rounded-full bg-gradient-to-br from-red-500 to-rose-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow">
                -%{discountPercent(p.price, p.discountPrice!)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
