import { apiFetchServer } from "./apiServer";
import type {
  PageDto,
  SuperAdminRestaurantDto,
  SuperAdminStatsDto,
  SuperAdminUserDto,
  UserListParams,
  UserRefDto,
} from "./backendTypes";
import { userListQuery } from "./userListQuery";

export async function listUsersServer(params: UserListParams): Promise<PageDto<SuperAdminUserDto>> {
  return apiFetchServer<PageDto<SuperAdminUserDto>>(`/superadmin/users?${userListQuery(params)}`);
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
