import { apiFetchServer } from "./apiServer";
import type { PageDto, SuperAdminRestaurantDto, SuperAdminStatsDto, SuperAdminUserDto, UserRefDto } from "./backendTypes";

export async function listUsersServer(size: number): Promise<PageDto<SuperAdminUserDto>> {
  return apiFetchServer<PageDto<SuperAdminUserDto>>(`/superadmin/users?page=0&size=${size}`);
}

export async function listUserOptionsServer(): Promise<UserRefDto[]> {
  return apiFetchServer<UserRefDto[]>("/superadmin/users/options");
}

export async function listRestaurantsServer(): Promise<SuperAdminRestaurantDto[]> {
  return apiFetchServer<SuperAdminRestaurantDto[]>("/superadmin/restaurants");
}

export async function getStatsServer(): Promise<SuperAdminStatsDto> {
  return apiFetchServer<SuperAdminStatsDto>("/superadmin/stats");
}
