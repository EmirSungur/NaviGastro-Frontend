import { describe, expect, it } from "vitest";
import { localizedName, localizedDescription } from "../types";

describe("localizedName", () => {
  const item = { name: { tr: "Mercimek Çorbası", en: "Lentil Soup", ru: null, de: null } };

  it("returns the Turkish name when lang is tr", () => {
    expect(localizedName(item, "tr")).toBe("Mercimek Çorbası");
  });

  it("returns the requested language when available", () => {
    expect(localizedName(item, "en")).toBe("Lentil Soup");
  });

  it("falls back to English then Turkish when a language is missing", () => {
    expect(localizedName(item, "ru")).toBe("Lentil Soup");
  });

  it("falls back to Turkish when neither the requested language nor English exist", () => {
    const trOnly = { name: { tr: "Baklava" } };
    expect(localizedName(trOnly, "de")).toBe("Baklava");
  });
});

describe("localizedDescription", () => {
  it("returns null when there is no description", () => {
    expect(localizedDescription({ description: null }, "en")).toBeNull();
  });

  it("falls back the same way as localizedName", () => {
    const item = { description: { tr: "Açıklama", en: null, ru: null, de: null } };
    expect(localizedDescription(item, "de")).toBe("Açıklama");
  });
});
