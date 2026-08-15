import type { Allergen, LocalizedText } from "@/lib/types";
import { apiFetch } from "./apiClient";
import type { AllergenDto } from "./backendTypes";
import { mapAllergen } from "./mappers";
import { revalidateMenu } from "./revalidateMenu";

export interface AllergenWritePayload {
  name: LocalizedText;
  color?: string;
  sort_order?: number;
}

function toRequestBody(payload: AllergenWritePayload) {
  return { name: payload.name, color: payload.color, sortOrder: payload.sort_order };
}

export async function list(slug: string): Promise<Allergen[]> {
  const dtos = await apiFetch<AllergenDto[]>(`/admin/${slug}/allergens`);
  return dtos.map(mapAllergen);
}

export async function create(slug: string, payload: AllergenWritePayload): Promise<Allergen> {
  const dto = await apiFetch<AllergenDto>(`/admin/${slug}/allergens`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapAllergen(dto);
}

export async function update(slug: string, id: string, payload: AllergenWritePayload): Promise<Allergen> {
  const dto = await apiFetch<AllergenDto>(`/admin/${slug}/allergens/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapAllergen(dto);
}

export async function remove(slug: string, id: string): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/allergens/${id}`, { method: "DELETE" });
  await revalidateMenu(slug);
}
