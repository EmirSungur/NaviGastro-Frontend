import type { Allergen } from "@/lib/types";
import { apiFetchServer } from "./apiServer";
import type { AllergenDto } from "./backendTypes";
import { mapAllergen } from "./mappers";

export async function listServer(slug: string): Promise<Allergen[]> {
  const dtos = await apiFetchServer<AllergenDto[]>(`/admin/${slug}/allergens`);
  return dtos.map(mapAllergen);
}
