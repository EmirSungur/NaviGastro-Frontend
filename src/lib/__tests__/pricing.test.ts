import { describe, expect, it } from "vitest";
import { isTimedPriceActive, withActivePrice } from "../pricing";
import type { Product } from "../types";

// Türkiye saati UTC+3: 12:00 UTC = 15:00 TR
const at = (utcHour: number, utcMinute = 0) => new Date(Date.UTC(2026, 10, 13, utcHour, utcMinute));
const happy = { timedPrice: 60, timedStart: "15:00", timedEnd: "18:00" };

describe("zamanlı fiyat", () => {
  it("aralığın içinde geçerli, bitişte geçersizdir", () => {
    expect(isTimedPriceActive(happy, at(12, 0))).toBe(true); // 15:00 TR
    expect(isTimedPriceActive(happy, at(14, 59))).toBe(true); // 17:59 TR
    expect(isTimedPriceActive(happy, at(15, 0))).toBe(false); // 18:00 TR
    expect(isTimedPriceActive(happy, at(11, 59))).toBe(false); // 14:59 TR
  });

  it("gece yarısını aşan aralığı destekler", () => {
    const night = { timedPrice: 50, timedStart: "22:00", timedEnd: "02:00" };
    expect(isTimedPriceActive(night, at(19, 30))).toBe(true); // 22:30 TR
    expect(isTimedPriceActive(night, at(22, 0))).toBe(true); // 01:00 TR
    expect(isTimedPriceActive(night, at(23, 0))).toBe(false); // 02:00 TR
    expect(isTimedPriceActive(night, at(9, 0))).toBe(false); // 12:00 TR
  });

  it("zamanlı fiyat yoksa hiçbir zaman geçerli değildir", () => {
    expect(isTimedPriceActive({ timedPrice: null, timedStart: null, timedEnd: null }, at(12))).toBe(false);
  });

  it("geçerliyken indirimli fiyat olarak gösterilir, değilken ürün değişmez", () => {
    const p = { price: 80, discountPrice: null, ...happy } as unknown as Product;
    expect(withActivePrice(p, at(12)).discountPrice).toBe(60);
    expect(withActivePrice(p, at(5))).toBe(p);
  });
});
