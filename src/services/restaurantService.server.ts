import { apiFetchServer } from "./apiServer";
import type { RestaurantAccessDto, RestaurantSummaryDto } from "./backendTypes";

/** Server Component'lerde (layout.tsx/page.tsx) kullanılır — next/headers gerektirir. */
export async function listMineServer(): Promise<RestaurantSummaryDto[]> {
  return apiFetchServer<RestaurantSummaryDto[]>("/restaurants/me");
}

/** Erişim yoksa 403 fırlatır. Süper admin başkasının restoranını açıyorsa superAdminView=true döner. */
export async function getAccessServer(slug: string): Promise<RestaurantAccessDto> {
  return apiFetchServer<RestaurantAccessDto>(`/restaurants/${slug}/access`);
}
