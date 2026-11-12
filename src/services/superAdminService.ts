import { apiFetch, apiFetchBlob } from "./apiClient";
import { userListQuery } from "./userListQuery";
import type {
  BulkUserActionRequestDto,
  BulkUserActionResponseDto,
  OnboardingRequestDto,
  OnboardingResponseDto,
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
  return apiFetch<PageDto<SuperAdminUserDto>>(`/superadmin/users?${userListQuery(params)}`);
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

/** Restoran adından okunur, boş bir adres önerir ("Lezzet Sofrası" -> "lezzet-sofrasi"). */
export async function suggestSlug(name: string): Promise<string> {
  const res = await apiFetch<{ slug: string }>(`/superadmin/restaurants/slug-suggestion?name=${encodeURIComponent(name)}`);
  return res.slug;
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

/** Yeni müşteri: restoran + yönetici + atama tek adımda (biri başarısızsa hiçbiri oluşmaz). */
export async function onboard(payload: OnboardingRequestDto): Promise<OnboardingResponseDto> {
  return apiFetch<OnboardingResponseDto>("/superadmin/onboarding", { method: "POST", body: JSON.stringify(payload) });
}

/** Birden fazla kullanıcıya aynı işlem; her biri ayrı denenir, başarısızlar yanıtta listelenir. */
export async function bulkUsers(payload: BulkUserActionRequestDto): Promise<BulkUserActionResponseDto> {
  return apiFetch<BulkUserActionResponseDto>("/superadmin/users/bulk", { method: "POST", body: JSON.stringify(payload) });
}

/** Restoran menüsünün yedeği (ZIP: menu.json + görseller). */
export async function downloadRestaurantBackup(id: string): Promise<Blob> {
  return apiFetchBlob(`/superadmin/restaurants/${id}/backup`);
}
