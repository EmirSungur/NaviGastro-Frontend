import { apiFetch } from "./apiClient";
import type {
  PageDto,
  SuperAdminRestaurantDto,
  SuperAdminRestaurantRequestDto,
  SuperAdminStatsDto,
  SuperAdminUserDto,
  SuperAdminUserRequestDto,
  UserListParams,
  UserRefDto,
} from "./backendTypes";

// Süper admin uçları backend'de SUPER_ADMIN rolüne kısıtlıdır; yetkisiz çağrılar 403 döner.

export async function listUsers(params: UserListParams): Promise<PageDto<SuperAdminUserDto>> {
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
  return apiFetch<PageDto<SuperAdminUserDto>>(`/superadmin/users?${qs.toString()}`);
}

export async function listUserOptions(): Promise<UserRefDto[]> {
  return apiFetch<UserRefDto[]>("/superadmin/users/options");
}

export async function getStats(): Promise<SuperAdminStatsDto> {
  return apiFetch<SuperAdminStatsDto>("/superadmin/stats");
}

export async function listRestaurants(): Promise<SuperAdminRestaurantDto[]> {
  return apiFetch<SuperAdminRestaurantDto[]>("/superadmin/restaurants");
}

export async function createUser(payload: SuperAdminUserRequestDto): Promise<SuperAdminUserDto> {
  return apiFetch<SuperAdminUserDto>("/superadmin/users", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateUser(id: string, payload: SuperAdminUserRequestDto): Promise<SuperAdminUserDto> {
  return apiFetch<SuperAdminUserDto>(`/superadmin/users/${id}`, { method: "PUT", body: JSON.stringify(payload) });
}

export async function setUserActive(id: string, active: boolean): Promise<SuperAdminUserDto> {
  return apiFetch<SuperAdminUserDto>(`/superadmin/users/${id}/active`, {
    method: "PUT",
    body: JSON.stringify({ active }),
  });
}

export async function removeUser(id: string): Promise<void> {
  await apiFetch<void>(`/superadmin/users/${id}`, { method: "DELETE" });
}

export async function createRestaurant(payload: SuperAdminRestaurantRequestDto): Promise<SuperAdminRestaurantDto> {
  return apiFetch<SuperAdminRestaurantDto>("/superadmin/restaurants", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateRestaurant(
  id: string,
  payload: SuperAdminRestaurantRequestDto,
): Promise<SuperAdminRestaurantDto> {
  return apiFetch<SuperAdminRestaurantDto>(`/superadmin/restaurants/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function setRestaurantActive(id: string, active: boolean): Promise<SuperAdminRestaurantDto> {
  return apiFetch<SuperAdminRestaurantDto>(`/superadmin/restaurants/${id}/active`, {
    method: "PUT",
    body: JSON.stringify({ active }),
  });
}

export async function setRestaurantAdmins(id: string, userIds: string[]): Promise<SuperAdminRestaurantDto> {
  return apiFetch<SuperAdminRestaurantDto>(`/superadmin/restaurants/${id}/admins`, {
    method: "PUT",
    body: JSON.stringify({ userIds }),
  });
}

/** Geri alınamaz: restoranı ve tüm verisini siler. confirmSlug restoranın adresiyle aynen eşleşmeli. */
export async function removeRestaurant(id: string, confirmSlug: string): Promise<void> {
  await apiFetch<void>(`/superadmin/restaurants/${id}?confirm=${encodeURIComponent(confirmSlug)}`, {
    method: "DELETE",
  });
}
