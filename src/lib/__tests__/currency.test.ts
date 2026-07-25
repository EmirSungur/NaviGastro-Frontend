import { describe, expect, it } from "vitest";
import { formatPrice } from "../currency";

describe("formatPrice", () => {
  it("formats a whole number without decimals", () => {
    expect(formatPrice(120, "TRY", "tr")).toBe("120 ₺");
  });

  it("formats a fractional number with two decimals", () => {
    expect(formatPrice(19.9, "USD", "en")).toBe("19.90 USD");
  });

  it("uses the ₺ symbol for TRY regardless of language", () => {
    expect(formatPrice(50, "TRY", "en")).toContain("₺");
  });

  it("falls back to the raw currency code for non-TRY currencies", () => {
    expect(formatPrice(10, "EUR", "de")).toContain("EUR");
  });
});
