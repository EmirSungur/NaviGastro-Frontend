import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { adjustPrice } from "../price-adjust";
import { discountLabel } from "../currency";
import { isTimedPriceActive } from "../pricing";
import { parseCsv, planCsvImport, productsToCsv } from "../product-csv";
import type { Category, Product } from "../types";

/** Özellik tabanlı testler: rastgele girdilerle değişmezleri (invariant) doğrular. */

const cents = fc.integer({ min: 0, max: 10_000_000 }).map((n) => n / 100);

describe("adjustPrice (özellik)", () => {
  it("sonuç hiçbir zaman negatif değil ve en fazla 2 ondalık basamaklı", () => {
    fc.assert(
      fc.property(cents, fc.integer({ min: -500, max: 500 }), (price, percent) => {
        const r = adjustPrice(price, percent);
        expect(r).toBeGreaterThanOrEqual(0);
        expect(Math.round(r * 100) / 100).toBe(r);
      }),
    );
  });

  it("%0 değişim fiyatı değiştirmez", () => {
    fc.assert(fc.property(cents, (price) => { expect(adjustPrice(price, 0)).toBe(price); }));
  });

  it("zam fiyatı düşürmez, indirim artırmaz", () => {
    fc.assert(
      fc.property(cents, fc.integer({ min: 0, max: 300 }), (price, p) => {
        expect(adjustPrice(price, p)).toBeGreaterThanOrEqual(price);
        expect(adjustPrice(price, -p)).toBeLessThanOrEqual(price);
      }),
    );
  });
});

describe("discountLabel (özellik)", () => {
  it("indirim varsa %1–%100 arası etiket üretir, yoksa boş döner", () => {
    fc.assert(
      fc.property(fc.double({ min: -10, max: 1000, noNaN: true }), fc.double({ min: -10, max: 1000, noNaN: true }), (price, disc) => {
        const label = discountLabel(price, disc);
        if (price > 0 && disc > 0 && disc < price) {
          const n = Number(label.replace("-%", ""));
          expect(n).toBeGreaterThanOrEqual(0);
          expect(n).toBeLessThanOrEqual(100);
        } else {
          expect(label).toBe("");
        }
      }),
    );
  });
});

describe("isTimedPriceActive (özellik)", () => {
  const hhmm = fc.tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 })).map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

  it("başlangıç ve bitiş farklıysa günün her dakikası ya aralığın içindedir ya da dışında; ters aralık tamamlayıcıdır", () => {
    fc.assert(
      fc.property(hhmm, hhmm, fc.integer({ min: 0, max: 1439 }), (start, end, minuteOfDay) => {
        fc.pre(start !== end);
        // Europe/Istanbul UTC+3 sabit: 00:00 yerel = 21:00 UTC bir önceki gün.
        const now = new Date(Date.UTC(2026, 0, 15, 0, 0) + (minuteOfDay - 180) * 60_000);
        const a = isTimedPriceActive({ timedPrice: 1, timedStart: start, timedEnd: end }, now);
        const b = isTimedPriceActive({ timedPrice: 1, timedStart: end, timedEnd: start }, now);
        expect(a).toBe(!b); // [start,end) ve [end,start) birbirinin tamamlayıcısı
        const s = minutes(start);
        const e = minutes(end);
        const expected = s < e ? minuteOfDay >= s && minuteOfDay < e : minuteOfDay >= s || minuteOfDay < e;
        expect(a).toBe(expected);
      }),
    );
  });

  it("fiyat ya da saat eksikse hiçbir zaman aktif değildir", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 31 }), (t) => {
        const now = new Date(t * 1000);
        expect(isTimedPriceActive({ timedPrice: null, timedStart: "10:00", timedEnd: "12:00" }, now)).toBe(false);
        expect(isTimedPriceActive({ timedPrice: 5, timedStart: null, timedEnd: "12:00" }, now)).toBe(false);
      }),
    );
  });
});

describe("CSV (özellik)", () => {
  // Ayraç, tırnak ve satır sonu içeren, baş/son boşluğu olmayan rastgele metinler.
  const text = fc
    .string({ minLength: 1, maxLength: 24, unit: fc.constantFrom(..."abcçğıöşüABC 01;\"|\n,.-") })
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.includes("|"));

  it("dışa aktarılan her dosya hatasız geri okunur ve ad, fiyat, kategori sırası korunur", () => {
    const category = (i: number): Category => ({ id: `c${i}`, name: { tr: `Kategori ${i}` } }) as unknown as Category;
    const cats = [0, 1, 2].map(category);
    const product = fc.record({
      name: text,
      price: cents,
      cat: fc.shuffledSubarray(["c0", "c1", "c2"], { minLength: 0, maxLength: 3 }),
      sold: fc.boolean(),
      active: fc.boolean(),
    });
    fc.assert(
      fc.property(fc.array(product, { minLength: 1, maxLength: 8 }), (items) => {
        const products = items.map(
          (it, i) =>
            ({
              id: `p${i}`,
              categoryIds: it.cat,
              name: { tr: it.name, en: null, ru: null, de: null },
              price: it.price,
              discountPrice: null,
              isSoldOut: it.sold,
              isActive: it.active,
            }) as unknown as Product,
        );
        const csv = productsToCsv(products, cats);
        expect(parseCsv(csv).length).toBe(products.length + 1);
        const plan = planCsvImport(csv, products, cats);
        expect(plan.errors).toEqual([]);
        plan.rows.forEach((row, i) => {
          expect(row.name.tr).toBe(items[i].name);
          expect(row.price).toBeCloseTo(items[i].price, 2);
          expect(row.categoryIds).toEqual(items[i].cat); // ilk kategori ana kategori: sıra korunmalı
          expect(row.isSoldOut).toBe(items[i].sold);
          expect(row.isActive).toBe(items[i].active);
        });
      }),
    );
  });

  it("rastgele metin ayrıştırıcıyı çökertmez", () => {
    fc.assert(fc.property(fc.string({ maxLength: 200 }), (s) => {
      const plan = planCsvImport(s, [], []);
      expect(Array.isArray(plan.rows)).toBe(true);
      expect(Array.isArray(plan.errors)).toBe(true);
    }));
  });
});
