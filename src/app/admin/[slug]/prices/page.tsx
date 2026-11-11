import * as productService from "@/services/productService.server";
import * as categoryService from "@/services/categoryService.server";
import { ApiError } from "@/services/apiClient";
import PriceListClient from "@/components/admin/PriceListClient";

export const revalidate = 0;

export default async function AdminPricesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let products, categories;
  try {
    [products, categories] = await Promise.all([productService.listServer(slug), categoryService.listServer(slug)]);
  } catch (err) {
    if (err instanceof ApiError) return null;
    throw err;
  }

  return <PriceListClient initialProducts={products} categories={categories} />;
}
