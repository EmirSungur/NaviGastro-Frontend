import type { LocalizedText, Product } from "@/lib/types";
import { apiFetch } from "./apiClient";
import type { ProductDto } from "./backendTypes";
import { mapProduct } from "./mappers";
import { revalidateMenu } from "./revalidateMenu";

/** PUT tüm alanları koşulsuz yazar — is_active gibi tek bir alanı değiştirirken bile ürünün tüm verisi gönderilmeli. */
export interface ProductWritePayload {
  name: LocalizedText;
  description: LocalizedText | null;
  ingredients: LocalizedText | null;
  price: number;
  discount_price: number | null;
  category_id: string | null;
  tag_ids: string[];
  allergen_ids: string[];
  image_url: string | null;
  gallery_urls: string[];
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  is_active?: boolean;
  sort_order?: number;
}

function toRequestBody(payload: ProductWritePayload) {
  return {
    categoryId: payload.category_id,
    name: payload.name,
    description: payload.description,
    ingredients: payload.ingredients,
    price: payload.price,
    discountPrice: payload.discount_price,
    imageUrl: payload.image_url,
    galleryUrls: payload.gallery_urls,
    allergenIds: payload.allergen_ids,
    tagIds: payload.tag_ids,
    isActive: payload.is_active,
    sortOrder: payload.sort_order,
    calories: payload.calories,
    proteinG: payload.protein_g,
    carbsG: payload.carbs_g,
    fatG: payload.fat_g,
  };
}

export async function list(slug: string): Promise<Product[]> {
  const dtos = await apiFetch<ProductDto[]>(`/admin/${slug}/products`);
  return dtos.map(mapProduct);
}

export async function create(slug: string, payload: ProductWritePayload): Promise<Product> {
  const dto = await apiFetch<ProductDto>(`/admin/${slug}/products`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapProduct(dto);
}

export async function update(slug: string, id: string, payload: ProductWritePayload): Promise<Product> {
  const dto = await apiFetch<ProductDto>(`/admin/${slug}/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapProduct(dto);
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
