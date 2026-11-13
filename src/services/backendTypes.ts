import type { components } from "@/api/schema";

// Tipler backend sözleşmesinden türetilir (npm run gen:api).
type S = components["schemas"];

export type UserRoleDto = NonNullable<S["LoginResponse"]["role"]>;

export type LoginResponseDto = S["LoginResponse"];
export type RestaurantSummaryDto = S["RestaurantSummary"];
export type RestaurantAccessDto = S["RestaurantAccessResponse"];
export type SuperAdminUserDto = S["SuperAdminUserResponse"];
export type SuperAdminUserRequestDto = S["SuperAdminUserRequest"];
export type SuperAdminRestaurantDto = S["SuperAdminRestaurantResponse"];
export type SuperAdminRestaurantRequestDto = S["SuperAdminRestaurantRequest"];
export type UserRefDto = S["UserRef"];
export type SuperAdminStatsDto = S["SuperAdminStatsResponse"];
export type AppConfigDto = S["AppConfigResponse"];
export type OnboardingRequestDto = S["OnboardingRequest"];
export type OnboardingResponseDto = S["OnboardingResponse"];
export type BulkUserActionRequestDto = S["BulkUserActionRequest"];
export type BulkUserActionResponseDto = S["BulkUserActionResponse"];
export type BulkAction = BulkUserActionRequestDto["action"];
export type ApiErrorCode = S["ErrorCode"];
export type PageDto<T> = Omit<S["PageResponseSuperAdminUserResponse"], "items"> & { items: T[] };

// Aşağıdakiler frontend'in kendi liste durumu.
export type UserSort = "createdAt" | "lastLogin" | "email";

export interface UserListParams {
  page: number;
  size: number;
  q: string;
  role: "" | UserRoleDto;
  restaurantId: string;
  status: "" | "active" | "inactive";
  flag: "" | "defaultPassword" | "neverLoggedIn";
  sort: UserSort;
  dir: "asc" | "desc";
}

