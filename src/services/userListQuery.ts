import type { UserListParams } from "./backendTypes";

/** Kullanıcı listesi parametrelerini API sorgu dizgesine çevirir (sunucu ve istemci aynı kodu kullanır). */
export function userListQuery(params: UserListParams): string {
  const qs = new URLSearchParams({
    page: String(params.page),
    size: String(params.size),
    sort: params.sort,
    dir: params.dir,
  });
  if (params.q.trim()) qs.set("q", params.q.trim());
  if (params.role) qs.set("role", params.role);
  if (params.restaurantId) qs.set("restaurantId", params.restaurantId);
  if (params.status) qs.set("status", params.status);
  if (params.flag) qs.set("flag", params.flag);
  return qs.toString();
}
