import type { Category } from "@/lib/types";
import { apiFetchServer } from "./apiServer";

export async function listServer(slug: string): Promise<Category[]> {
  const dtos = await apiFetchServer<Category[]>(`/admin/${slug}/categories`);
  return dtos;
}
