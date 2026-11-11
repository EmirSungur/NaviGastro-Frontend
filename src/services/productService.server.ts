import type { Product } from "@/lib/types";
import { apiFetchServer } from "./apiServer";

export async function listServer(slug: string): Promise<Product[]> {
  const dtos = await apiFetchServer<Product[]>(`/admin/${slug}/products`);
  return dtos;
}
