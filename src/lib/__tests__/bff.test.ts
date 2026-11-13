import { describe, expect, it } from "vitest";
import { isHttps, isSafePath, isSameSiteRequest } from "../bff";

const h = (o: Record<string, string>) => new Headers(o);

describe("isSafePath", () => {
  it("normal yolları kabul eder", () => {
    expect(isSafePath(["admin", "lezzet-sofrasi", "products"])).toBe(true);
  });
  it("boş, nokta ve eğik çizgi içeren parçaları reddeder", () => {
    expect(isSafePath([])).toBe(false);
    expect(isSafePath(["admin", ".."])).toBe(false);
    expect(isSafePath(["a", ""])).toBe(false);
    expect(isSafePath(["a/b"])).toBe(false);
    expect(isSafePath(["a\\b"])).toBe(false);
    expect(isSafePath(["a%2fb"])).toBe(false);
  });
});

describe("isSameSiteRequest", () => {
  it("okuma isteklerine her zaman izin verir", () => {
    expect(isSameSiteRequest(h({ "sec-fetch-site": "cross-site" }), "GET")).toBe(true);
  });
  it("değiştiren isteklerde başka siteyi reddeder, aynı siteyi kabul eder", () => {
    expect(isSameSiteRequest(h({ "sec-fetch-site": "cross-site" }), "POST")).toBe(false);
    expect(isSameSiteRequest(h({ "sec-fetch-site": "same-site" }), "DELETE")).toBe(false);
    expect(isSameSiteRequest(h({ "sec-fetch-site": "same-origin" }), "POST")).toBe(true);
  });
  it("Sec-Fetch-Site yoksa Origin ile ana bilgisayarı karşılaştırır", () => {
    expect(isSameSiteRequest(h({ origin: "http://a.com", host: "a.com" }), "PUT")).toBe(true);
    expect(isSameSiteRequest(h({ origin: "http://evil.com", host: "a.com" }), "PUT")).toBe(false);
    expect(isSameSiteRequest(h({ origin: "http://a.com", "x-forwarded-host": "a.com", host: "backend:3000" }), "PUT")).toBe(true);
    expect(isSameSiteRequest(h({ origin: "bozuk", host: "a.com" }), "PUT")).toBe(false);
  });
  it("Origin hiç yoksa (tarayıcı dışı istemci) izin verir", () => {
    expect(isSameSiteRequest(h({}), "POST")).toBe(true);
  });
});

describe("isHttps", () => {
  it("X-Forwarded-Proto'ya, yoksa istek protokolüne bakar", () => {
    expect(isHttps(h({ "x-forwarded-proto": "https" }), "http:")).toBe(true);
    expect(isHttps(h({ "x-forwarded-proto": "https, http" }), "http:")).toBe(true);
    expect(isHttps(h({}), "https:")).toBe(true);
    expect(isHttps(h({}), "http:")).toBe(false);
  });
});
