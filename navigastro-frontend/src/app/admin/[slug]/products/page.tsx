import * as productService from "@/services/productService.server";
import * as categoryService from "@/services/categoryService.server";
import * as allergenService from "@/services/allergenService.server";
import * as tagService from "@/services/tagService.server";
import { ApiError } from "@/services/apiClient";
import ProductsClient from "@/components/admin/ProductsClient";

export const revalidate = 0;

export default async function AdminProductsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let products, categories, allergens, tags;
  try {
    [products, categories, allergens, tags] = await Promise.all([
      productService.listServer(slug),
      categoryService.listServer(slug),
      allergenService.listServer(slug),
      tagService.listServer(slug),
    ]);
  } catch (err) {
    if (err instanceof ApiError) return null;
    throw err;
  }

  return <ProductsClient initialProducts={products} categories={categories} allergens={allergens} tags={tags} />;
}
