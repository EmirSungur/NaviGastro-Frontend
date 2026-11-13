import { describe, expect, it } from "vitest";
import { isValidHttpUrl } from "../url";

describe("isValidHttpUrl", () => {
  it("geçerli http(s) adreslerini kabul eder", () => {
    expect(isValidHttpUrl("https://instagram.com/demo")).toBe(true);
    expect(isValidHttpUrl("http://example.com")).toBe(true);
  });

  it("yarım, bozuk ve http dışı adresleri reddeder", () => {
    expect(isValidHttpUrl("")).toBe(false);
    expect(isValidHttpUrl("instagram.com/demo")).toBe(false);
    expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isValidHttpUrl("https://")).toBe(false);
    expect(isValidHttpUrl("https://localhost")).toBe(false);
  });
});
