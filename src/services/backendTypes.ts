import type { components } from "@/api/schema";

// Backend yanıt/istek tipleri src/api/schema.d.ts'ten (backend sözleşmesi, `npm run gen:api`) türetilir; elle kopya yoktur.
// Backend bir alanı değiştirirse bu dosyalar derlenmez hâle gelir ve fark edilir.
type S = components["schemas"];

/** RESTAURANT_ADMIN kendi restoranının menüsünü yönetir; SUPER_ADMIN platformun kullanıcılarını yönetir. */
export type UserRoleDto = S["LoginResponse"]["role"];

export type LoginResponseDto = S["LoginResponse"];
export type RestaurantSummaryDto = S["RestaurantSummary"];
export type RestaurantAccessDto = S["RestaurantAccessResponse"];
export type SuperAdminUserDto = S["SuperAdminUserResponse"];
export type SuperAdminUserRequestDto = S["SuperAdminUserRequest"];
export type SuperAdminRestaurantDto = S["SuperAdminRestaurantResponse"];
export type SuperAdminRestaurantRequestDto = S["SuperAdminRestaurantRequest"];
export type UserRefDto = S["UserRef"];
export type SuperAdminStatsDto = S["SuperAdminStatsResponse"];
/** Sunucunun uyguladığı sınırlar (GET /api/config); istemci kendi kopyasını tutmaz. */
export type AppConfigDto = S["AppConfigResponse"];
export type OnboardingRequestDto = S["OnboardingRequest"];
export type OnboardingResponseDto = S["OnboardingResponse"];
export type BulkUserActionRequestDto = S["BulkUserActionRequest"];
export type BulkUserActionResponseDto = S["BulkUserActionResponse"];
export type BulkAction = BulkUserActionRequestDto["action"];
export type ApiErrorCode = S["ErrorCode"];
export type PageDto<T> = Omit<S["PageResponseSuperAdminUserResponse"], "items"> & { items: T[] };

// Aşağıdakiler sözleşmenin parçası değil, frontend'in kendi liste durumudur.
export type UserSort = "createdAt" | "lastLogin" | "email";

export interface UserListParams {
  page: number;
  size: number;
  q: string;
  role: "" | UserRoleDto;
  restaurantId: string;
  status: "" | "active" | "inactive";
  /** "Dikkat gerektirenler" şeridinden gelen özel filtreler. */
  flag: "" | "defaultPassword" | "neverLoggedIn";
  sort: UserSort;
  dir: "asc" | "desc";
}

