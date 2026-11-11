import type { UserListParams } from "@/services/backendTypes";

export const PAGE_SIZE = 20;

export const DEFAULT_PARAMS: UserListParams = {
  page: 0,
  size: PAGE_SIZE,
  q: "",
  role: "",
  restaurantId: "",
  status: "",
  sort: "createdAt",
  dir: "asc",
};
