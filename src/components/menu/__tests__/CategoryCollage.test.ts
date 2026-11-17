import { describe, expect, it } from "vitest";
import type { Product } from "@/lib/types";
import { collageLimit, collageProducts } from "../CategoryCollage";

const p = (id: string, imageUrl: string | null) => ({ id, imageUrl }) as unknown as Product;

describe("collageProducts", () => {
  const products = [p("a", "/a.jpg"), p("b", null), p("c", "/c.jpg"), p("d", "/d.jpg"), p("e", "/e.jpg")];

  it("duble kartta fotoğraflı ilk 3 ürünü sırayla alır", () => {
    expect(collageProducts(products, true).map((x) => x.id)).toEqual(["a", "c", "d"]);
  });

  it("normal kartta yer dar olduğundan 2 ürün alır", () => {
    expect(collageLimit(false)).toBe(2);
    expect(collageProducts(products, false).map((x) => x.id)).toEqual(["a", "c"]);
  });

  it("3'ten az fotoğraflı ürün varsa o kadarını döndürür", () => {
    expect(collageProducts([p("a", "/a.jpg"), p("b", null)], true).map((x) => x.id)).toEqual(["a"]);
  });

  it("fotoğraflı ürün ya da ürün listesi yoksa boş döner", () => {
    expect(collageProducts([p("a", null)], true)).toEqual([]);
    expect(collageProducts(undefined, true)).toEqual([]);
  });
});
