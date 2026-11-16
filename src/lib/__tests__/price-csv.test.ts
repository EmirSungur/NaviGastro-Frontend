import { describe, expect, it } from "vitest";
import { adjustPrice } from "../price-adjust";
import { parseCsv, planCsvImport, productsToCsv } from "../product-csv";
import type { Category, Product } from "../types";

const cats = [{ id: "c1", name: { tr: "Çorbalar" } }] as unknown as Category[];
const prods = [
  { id: "p1", categoryIds: ["c1"], name: { tr: 'Mercimek; "özel"', en: "Lentil" }, price: 45.5, discountPrice: null, isSoldOut: false, isActive: true },
] as unknown as Product[];

describe("adjustPrice", () => {
  it("yüzde uygular, kuruşa yuvarlar", () => {
    expect(adjustPrice(100, 10)).toBe(110);
    expect(adjustPrice(45, 10)).toBe(49.5);
    expect(adjustPrice(33.33, 10)).toBe(36.66);
    expect(adjustPrice(100, -20)).toBe(80);
    expect(adjustPrice(10, -150)).toBe(0);
  });
});

describe("CSV", () => {
  it("dışa aktarılan dosya geri okunabilir (tırnak, ayraç, virgüllü fiyat)", () => {
    const csv = productsToCsv(prods, cats);
    expect(csv.startsWith("﻿id;kategori")).toBe(true);
    const table = parseCsv(csv);
    expect(table[1][2]).toBe('Mercimek; "özel"');
    expect(table[1][6]).toBe("45,5");
    const plan = planCsvImport(csv, prods, cats);
    expect(plan.errors).toEqual([]);
    expect(plan.rows[0]).toMatchObject({ id: "p1", categoryIds: ["c1"], price: 45.5, isSoldOut: false, isActive: true });
  });

  it("id'siz satır yeni ürün olur, hatalı satırlar nedenleriyle bildirilir", () => {
    const csv = [
      "id;kategori;ad_tr;fiyat;indirimli_fiyat",
      ";Çorbalar;Yeni Çorba;30;",
      "yok;;Bilinmeyen;10;",
      ";;;10;",
      ";;Fiyatsız;abc;",
      ";;İndirimli;10;12",
      ";Yok Kategori;Ürün;10;",
    ].join("\n");
    const plan = planCsvImport(csv, prods, cats);
    expect(plan.rows).toHaveLength(1);
    expect(plan.rows[0]).toMatchObject({ id: null, categoryIds: ["c1"], price: 30 });
    expect(plan.errors.map((e) => `${e.line}:${e.reason}`)).toEqual([
      "3:unknown_id",
      "4:name_required",
      "5:price_invalid",
      "6:discount_invalid",
      "7:category_unknown",
    ]);
  });

  it("zorunlu sütunlar yoksa dosyayı reddeder", () => {
    expect(planCsvImport("a;b\n1;2", prods, cats).errors[0].reason).toBe("columns");
  });
});
