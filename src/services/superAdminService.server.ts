import { apiFetchServer } from "./apiServer";
import type { RestaurantSummaryDto, SuperAdminUserDto } from "./backendTypes";

export async function listUsersServer(): Promise<SuperAdminUserDto[]> {
  return apiFetchServer<SuperAdminUserDto[]>("/superadmin/users");
}

export async function listRestaurantsServer(): Promise<RestaurantSummaryDto[]> {
  return apiFetchServer<RestaurantSummaryDto[]>("/superadmin/restaurants");
}
