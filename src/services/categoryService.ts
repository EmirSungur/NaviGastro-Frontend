import type { components } from "@/api/schema";
import { toLocalizedMap, type Category, type LocalizedText } from "@/lib/types";
import { apiFetch } from "./apiClient";
import { revalidateMenu } from "./revalidateMenu";

export interface CategoryWritePayload {
  name: LocalizedText;
  imageUrl?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  isWide?: boolean;
  autoImage?: boolean;
}

export function toRequestBody(payload: CategoryWritePayload): components["schemas"]["CategoryRequest"] {
  return {
    name: toLocalizedMap(payload.name),
    imageUrl: payload.imageUrl,
    sortOrder: payload.sortOrder,
    isActive: payload.isActive,
    isWide: payload.isWide,
    autoImage: payload.autoImage,
  };
}

export async function list(slug: string): Promise<Category[]> {
  const dtos = await apiFetch<Category[]>(`/admin/${slug}/categories`);
  return dtos;
}

export async function create(slug: string, payload: CategoryWritePayload): Promise<Category> {
  const dto = await apiFetch<Category>(`/admin/${slug}/categories`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
}

export async function update(slug: string, id: string, payload: CategoryWritePayload): Promise<Category> {
  const dto = await apiFetch<Category>(`/admin/${slug}/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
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
