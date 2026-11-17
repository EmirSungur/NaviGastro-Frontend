import type { components } from "@/api/schema";
import { toLocalizedMap, type LocalizedText, type Product } from "@/lib/types";
import { apiFetch } from "./apiClient";
import { revalidateMenu } from "./revalidateMenu";

/** PUT tüm alanları yazar: tek alan değişse de tüm veri gönderilmeli. */
export interface ProductWritePayload {
  name: LocalizedText;
  description: LocalizedText | null;
  ingredients: LocalizedText | null;
  price: number;
  discountPrice: number | null;
  isSoldOut?: boolean;
  timedPrice?: number | null;
  timedStart?: string | null;
  timedEnd?: string | null;
  /** Sıralı: ilk kategori ana kategoridir. */
  categoryIds: string[];
  primaryCategoryId?: string | null;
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

/** Var olan üründen yazma verisi çıkarır (PUT tüm alanları yazar); değişen alanlar overrides ile verilir. */
export function productToPayload(p: Product, overrides: Partial<ProductWritePayload> = {}): ProductWritePayload {
  return {
    name: p.name,
    description: p.description,
    ingredients: p.ingredients,
    price: p.price,
    discountPrice: p.discountPrice,
    isSoldOut: p.isSoldOut,
    timedPrice: p.timedPrice,
    timedStart: p.timedStart,
    timedEnd: p.timedEnd,
    categoryIds: p.categoryIds,
    primaryCategoryId: p.primaryCategoryId,
    tagIds: p.tagIds,
    allergenIds: p.allergenIds,
    imageUrl: p.imageUrl,
    galleryUrls: p.galleryUrls,
    calories: p.calories,
    proteinG: p.proteinG,
    carbsG: p.carbsG,
    fatG: p.fatG,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    ...overrides,
  };
}

function toRequestBody(payload: ProductWritePayload): components["schemas"]["ProductRequest"] {
  return {
    categoryIds: payload.categoryIds,
    primaryCategoryId: payload.primaryCategoryId ?? payload.categoryIds[0] ?? null,
    name: toLocalizedMap(payload.name),
    description: payload.description ? toLocalizedMap(payload.description) : null,
    ingredients: payload.ingredients ? toLocalizedMap(payload.ingredients) : null,
    price: payload.price,
    discountPrice: payload.discountPrice,
    isSoldOut: payload.isSoldOut,
    timedPrice: payload.timedPrice ?? null,
    timedStart: payload.timedStart ?? null,
    timedEnd: payload.timedEnd ?? null,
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
