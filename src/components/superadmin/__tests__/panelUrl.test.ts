import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS } from "../panelConstants";
import {
  DEFAULT_RESTAURANTS_STATE,
  buildRestaurantsQuery,
  buildUsersQuery,
  parseRestaurantsState,
  parseUsersParams,
} from "../panelUrl";

describe("panelUrl: kullanıcılar", () => {
  it("varsayılan durumda adres boş kalır", () => {
    expect(buildUsersQuery(DEFAULT_PARAMS)).toBe("");
  });

  it("filtreleri adrese yazar ve geri okur (yenileme/paylaşım)", () => {
    const params = parseUsersParams(
      new URLSearchParams("q=ali&role=SUPER_ADMIN&status=inactive&flag=neverLoggedIn&sort=lastLogin&dir=desc&page=2"),
    );
    expect(params).toMatchObject({
      q: "ali",
      role: "SUPER_ADMIN",
      status: "inactive",
      flag: "neverLoggedIn",
      sort: "lastLogin",
      dir: "desc",
      page: 2,
    });
    expect(parseUsersParams(new URLSearchParams(buildUsersQuery(params).slice(1)))).toEqual(params);
  });

  it("sunucu tarafı (düz nesne) ve istemci tarafı (URLSearchParams) aynı sonucu verir", () => {
    expect(parseUsersParams({ q: "x", flag: "defaultPassword" })).toEqual(
      parseUsersParams(new URLSearchParams("q=x&flag=defaultPassword")),
    );
  });

  it("bozuk ya da bilinmeyen değerleri sessizce varsayılana düşürür", () => {
    const params = parseUsersParams(
      new URLSearchParams("role=ROOT&status=x&flag=<script>&sort=password&dir=up&page=-5&rid=not-a-uuid"),
    );
    expect(params).toEqual(DEFAULT_PARAMS);
  });

  it("geçerli restoran kimliğini korur, geçersizini atar", () => {
    const id = "f3f72cdc-8b3f-4e86-8ac0-5a2ce8b11256";
    expect(parseUsersParams(new URLSearchParams(`rid=${id}`)).restaurantId).toBe(id);
    expect(parseUsersParams(new URLSearchParams("rid=../../etc")).restaurantId).toBe("");
  });

  it("çok uzun arama metnini kısaltır", () => {
    expect(parseUsersParams(new URLSearchParams(`q=${"a".repeat(500)}`)).q).toHaveLength(100);
  });
});

describe("panelUrl: restoranlar", () => {
  it("varsayılan durumda adres boş kalır", () => {
    expect(buildRestaurantsQuery(DEFAULT_RESTAURANTS_STATE)).toBe("");
  });

  it("filtre ve aramayı yazar ve geri okur", () => {
    const state = parseRestaurantsState(new URLSearchParams("rf=noAdmin&rq=lezzet"));
    expect(state).toEqual({ filter: "noAdmin", query: "lezzet" });
    expect(parseRestaurantsState(new URLSearchParams(buildRestaurantsQuery(state).slice(1)))).toEqual(state);
  });

  it("bilinmeyen filtreyi atar", () => {
    expect(parseRestaurantsState(new URLSearchParams("rf=zzz")).filter).toBe("");
  });
});
