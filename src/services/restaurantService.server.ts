import { apiFetchServer } from "./apiServer";
import type { RestaurantAccessDto, RestaurantSummaryDto } from "./backendTypes";

export async function listMineServer(): Promise<RestaurantSummaryDto[]> {
  return apiFetchServer<RestaurantSummaryDto[]>("/restaurants/me");
}

/** Erişim yoksa 403 fırlatır. */
export async function getAccessServer(slug: string): Promise<RestaurantAccessDto> {
  return apiFetchServer<RestaurantAccessDto>(`/restaurants/${slug}/access`);
}
