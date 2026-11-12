import type { UserListParams, UserRoleDto, UserSort } from "@/services/backendTypes";
import { DEFAULT_PARAMS } from "./panelConstants";

export type RestaurantFilter = "" | "noAdmin" | "noSettings" | "inactive";

/** Restoranlar sayfasının adrese yansıyan durumu. */
export interface RestaurantsUrlState {
  filter: RestaurantFilter;
  query: string;
}

export const DEFAULT_RESTAURANTS_STATE: RestaurantsUrlState = { filter: "", query: "" };

/** Sunucu tarafı (düz nesne) ve istemci tarafı (URLSearchParams) aynı biçimde okunur. */
type Source = Record<string, string | string[] | undefined> | URLSearchParams;

const ROLES: UserRoleDto[] = ["RESTAURANT_ADMIN", "SUPER_ADMIN"];
const STATUSES = ["active", "inactive"] as const;
const FLAGS = ["defaultPassword", "neverLoggedIn"] as const;
const SORTS: UserSort[] = ["createdAt", "lastLogin", "email"];
const RESTAURANT_FILTERS: RestaurantFilter[] = ["noAdmin", "noSettings", "inactive"];
const UUID = /^[0-9a-fA-F-]{36}$/;

function read(source: Source, key: string): string {
  if (source instanceof URLSearchParams) return source.get(key) ?? "";
  const v = source[key];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function pick<T extends string>(value: string, allowed: readonly T[]): T | "" {
  return (allowed as readonly string[]).includes(value) ? (value as T) : "";
}

// ---- Kullanıcılar sayfası ----

/** Adres çubuğundaki sorgudan kullanıcı filtrelerini okur; bozuk/bilinmeyen değerler sessizce varsayılana düşer. */
export function parseUsersParams(source: Source): UserListParams {
  const page = Number.parseInt(read(source, "page"), 10);
  const restaurantId = read(source, "rid");
  return {
    ...DEFAULT_PARAMS,
    q: read(source, "q").slice(0, 100),
    role: pick(read(source, "role"), ROLES),
    restaurantId: UUID.test(restaurantId) ? restaurantId : "",
    status: pick(read(source, "status"), STATUSES),
    flag: pick(read(source, "flag"), FLAGS),
    sort: pick(read(source, "sort"), SORTS) || DEFAULT_PARAMS.sort,
    dir: read(source, "dir") === "desc" ? "desc" : "asc",
    page: Number.isFinite(page) && page > 0 ? page : 0,
  };
}

/** Kullanıcı filtrelerini sorgu dizgesine çevirir; yalnızca varsayılandan farklı olanlar yazılır ("" = hepsi varsayılan). */
export function buildUsersQuery(p: UserListParams): string {
  const qs = new URLSearchParams();
  if (p.q) qs.set("q", p.q);
  if (p.role) qs.set("role", p.role);
  if (p.restaurantId) qs.set("rid", p.restaurantId);
  if (p.status) qs.set("status", p.status);
  if (p.flag) qs.set("flag", p.flag);
  if (p.sort !== DEFAULT_PARAMS.sort) qs.set("sort", p.sort);
  if (p.dir !== DEFAULT_PARAMS.dir) qs.set("dir", p.dir);
  if (p.page > 0) qs.set("page", String(p.page));
  const s = qs.toString();
  return s ? `?${s}` : "";
}

// ---- Restoranlar sayfası ----

export function parseRestaurantsState(source: Source): RestaurantsUrlState {
  return {
    filter: pick(read(source, "rf"), RESTAURANT_FILTERS),
    query: read(source, "rq").slice(0, 100),
  };
}

export function buildRestaurantsQuery(state: RestaurantsUrlState): string {
  const qs = new URLSearchParams();
  if (state.filter) qs.set("rf", state.filter);
  if (state.query) qs.set("rq", state.query);
  const s = qs.toString();
  return s ? `?${s}` : "";
}
