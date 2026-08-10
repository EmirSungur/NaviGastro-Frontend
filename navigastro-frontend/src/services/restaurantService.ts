import { apiFetch } from "./apiClient";
import type { RestaurantSummaryDto } from "./backendTypes";

/** Giriş yapan kullanıcının admini olduğu restoranlar. Alan adları backend ile birebir aynı (id/slug/name), mapper gerekmez. */
export async function listMine(): Promise<RestaurantSummaryDto[]> {
  return apiFetch<RestaurantSummaryDto[]>("/restaurants/me");
}
