import type { components } from "@/api/schema";
import { toLocalizedMap, type Allergen, type LocalizedText } from "@/lib/types";
import { apiFetch } from "./apiClient";
import { revalidateMenu } from "./revalidateMenu";

export interface AllergenWritePayload {
  name: LocalizedText;
  color?: string;
  sortOrder?: number;
}

function toRequestBody(payload: AllergenWritePayload): components["schemas"]["AllergenRequest"] {
  return { name: toLocalizedMap(payload.name), color: payload.color, sortOrder: payload.sortOrder };
}

export async function list(slug: string): Promise<Allergen[]> {
  const dtos = await apiFetch<Allergen[]>(`/admin/${slug}/allergens`);
  return dtos;
}

export async function create(slug: string, payload: AllergenWritePayload): Promise<Allergen> {
  const dto = await apiFetch<Allergen>(`/admin/${slug}/allergens`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
}

export async function update(slug: string, id: string, payload: AllergenWritePayload): Promise<Allergen> {
  const dto = await apiFetch<Allergen>(`/admin/${slug}/allergens/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
}

export async function remove(slug: string, id: string): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/allergens/${id}`, { method: "DELETE" });
  await revalidateMenu(slug);
}
