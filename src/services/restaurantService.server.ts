import { apiFetchServer } from "./apiServer";
import type { RestaurantSummaryDto } from "./backendTypes";

/** Server Component'lerde (layout.tsx/page.tsx) kullanılır — next/headers gerektirir. */
export async function listMineServer(): Promise<RestaurantSummaryDto[]> {
  return apiFetchServer<RestaurantSummaryDto[]>("/restaurants/me");
}
