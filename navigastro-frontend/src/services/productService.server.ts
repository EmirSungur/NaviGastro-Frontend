import type { Product } from "@/lib/types";
import { apiFetchServer } from "./apiServer";
import type { ProductDto } from "./backendTypes";
import { mapProduct } from "./mappers";

export async function listServer(slug: string): Promise<Product[]> {
  const dtos = await apiFetchServer<ProductDto[]>(`/admin/${slug}/products`);
  return dtos.map(mapProduct);
}
