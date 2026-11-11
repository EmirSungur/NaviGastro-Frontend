import type { Allergen } from "@/lib/types";
import { apiFetchServer } from "./apiServer";

export async function listServer(slug: string): Promise<Allergen[]> {
  const dtos = await apiFetchServer<Allergen[]>(`/admin/${slug}/allergens`);
  return dtos;
}
