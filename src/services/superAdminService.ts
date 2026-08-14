import { apiFetch } from "./apiClient";
import type { RestaurantSummaryDto, SuperAdminUserDto, SuperAdminUserRequestDto } from "./backendTypes";

// Süper admin uçları backend'de SUPER_ADMIN rolüne kısıtlıdır; yetkisiz çağrılar 403 döner.

export async function listUsers(): Promise<SuperAdminUserDto[]> {
  return apiFetch<SuperAdminUserDto[]>("/superadmin/users");
}

export async function listRestaurants(): Promise<RestaurantSummaryDto[]> {
  return apiFetch<RestaurantSummaryDto[]>("/superadmin/restaurants");
}

export async function createUser(payload: SuperAdminUserRequestDto): Promise<SuperAdminUserDto> {
  return apiFetch<SuperAdminUserDto>("/superadmin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateUser(id: string, payload: SuperAdminUserRequestDto): Promise<SuperAdminUserDto> {
  return apiFetch<SuperAdminUserDto>(`/superadmin/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function removeUser(id: string): Promise<void> {
  await apiFetch<void>(`/superadmin/users/${id}`, { method: "DELETE" });
}
