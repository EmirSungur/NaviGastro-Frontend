import type { Category } from "@/lib/types";
import { apiFetchServer } from "./apiServer";
import type { CategoryDto } from "./backendTypes";
import { mapCategory } from "./mappers";

export async function listServer(slug: string): Promise<Category[]> {
  const dtos = await apiFetchServer<CategoryDto[]>(`/admin/${slug}/categories`);
  return dtos.map(mapCategory);
}
