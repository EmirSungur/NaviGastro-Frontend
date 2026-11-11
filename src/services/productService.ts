import type { components } from "@/api/schema";
import { toLocalizedMap, type LocalizedText, type Product } from "@/lib/types";
import { apiFetch } from "./apiClient";
import { revalidateMenu } from "./revalidateMenu";

/** PUT tüm alanları koşulsuz yazar — isActive gibi tek bir alanı değiştirirken bile ürünün tüm verisi gönderilmeli. */
export interface ProductWritePayload {
  name: LocalizedText;
  description: LocalizedText | null;
  ingredients: LocalizedText | null;
  price: number;
  discountPrice: number | null;
  categoryId: string | null;
  tagIds: string[];
  allergenIds: string[];
  imageUrl: string | null;
  galleryUrls: string[];
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  isActive?: boolean;
  sortOrder?: number;
}

function toRequestBody(payload: ProductWritePayload): components["schemas"]["ProductRequest"] {
  return {
    categoryId: payload.categoryId,
    name: toLocalizedMap(payload.name),
    description: payload.description ? toLocalizedMap(payload.description) : null,
    ingredients: payload.ingredients ? toLocalizedMap(payload.ingredients) : null,
    price: payload.price,
    discountPrice: payload.discountPrice,
    imageUrl: payload.imageUrl,
    galleryUrls: payload.galleryUrls,
    allergenIds: payload.allergenIds,
    tagIds: payload.tagIds,
    isActive: payload.isActive,
    sortOrder: payload.sortOrder,
    calories: payload.calories,
    proteinG: payload.proteinG,
    carbsG: payload.carbsG,
    fatG: payload.fatG,
  };
}

export async function list(slug: string): Promise<Product[]> {
  const dtos = await apiFetch<Product[]>(`/admin/${slug}/products`);
  return dtos;
}

export async function create(slug: string, payload: ProductWritePayload): Promise<Product> {
  const dto = await apiFetch<Product>(`/admin/${slug}/products`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
}

export async function update(slug: string, id: string, payload: ProductWritePayload): Promise<Product> {
  const dto = await apiFetch<Product>(`/admin/${slug}/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
}

export async function remove(slug: string, id: string): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/products/${id}`, { method: "DELETE" });
  await revalidateMenu(slug);
}

export async function reorder(slug: string, orderedIds: string[]): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/products/reorder`, {
    method: "POST",
    body: JSON.stringify({ orderedIds }),
  });
  await revalidateMenu(slug);
}
