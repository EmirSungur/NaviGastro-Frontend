import type { Category, LocalizedText } from "@/lib/types";
import { apiFetch } from "./apiClient";
import type { CategoryDto } from "./backendTypes";
import { mapCategory } from "./mappers";
import { revalidateMenu } from "./revalidateMenu";

export interface CategoryWritePayload {
  name: LocalizedText;
  image_url?: string | null;
  sort_order?: number;
  is_active?: boolean;
  is_wide?: boolean;
}

export function toRequestBody(payload: CategoryWritePayload) {
  return {
    name: payload.name,
    imageUrl: payload.image_url,
    sortOrder: payload.sort_order,
    isActive: payload.is_active,
    isWide: payload.is_wide,
  };
}

export async function list(slug: string): Promise<Category[]> {
  const dtos = await apiFetch<CategoryDto[]>(`/admin/${slug}/categories`);
  return dtos.map(mapCategory);
}

export async function create(slug: string, payload: CategoryWritePayload): Promise<Category> {
  const dto = await apiFetch<CategoryDto>(`/admin/${slug}/categories`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapCategory(dto);
}

export async function update(slug: string, id: string, payload: CategoryWritePayload): Promise<Category> {
  const dto = await apiFetch<CategoryDto>(`/admin/${slug}/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapCategory(dto);
}

export async function remove(slug: string, id: string): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/categories/${id}`, { method: "DELETE" });
  await revalidateMenu(slug);
}

export async function reorder(slug: string, orderedIds: string[]): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/categories/reorder`, {
    method: "POST",
    body: JSON.stringify({ orderedIds }),
  });
  await revalidateMenu(slug);
}
