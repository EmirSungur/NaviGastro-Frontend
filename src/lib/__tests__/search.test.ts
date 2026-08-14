import { describe, expect, it } from "vitest";
import { bigrams, similarity } from "../search";

describe("bigrams", () => {
  it("splits a string into overlapping 2-char pairs", () => {
    expect(bigrams("abc")).toEqual(new Set(["ab", "bc"]));
  });

  it("lowercases and trims before splitting", () => {
    expect(bigrams("  AB  ")).toEqual(new Set(["ab"]));
  });

  it("returns an empty set for strings shorter than 2 chars", () => {
    expect(bigrams("a").size).toBe(0);
    expect(bigrams("").size).toBe(0);
  });
});

describe("similarity", () => {
  it("returns 1 for identical strings", () => {
    expect(similarity("pizza", "pizza")).toBe(1);
  });

  it("returns 0 for completely different strings", () => {
    expect(similarity("abc", "xyz")).toBe(0);
  });

  it("returns 0 when either string is empty", () => {
    expect(similarity("", "pizza")).toBe(0);
    expect(similarity("pizza", "")).toBe(0);
  });

  it("scores partial overlaps between 0 and 1", () => {
    const score = similarity("pizza", "pizzq");
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThan(1);
  });
});
