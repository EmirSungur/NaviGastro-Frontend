import * as categoryService from "@/services/categoryService.server";
import { ApiError } from "@/services/apiClient";
import CategoriesClient from "@/components/admin/CategoriesClient";

export const revalidate = 0;

export default async function AdminCategoriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const categories = await categoryService.listServer(slug).catch((err) => {
    if (err instanceof ApiError) return null;
    throw err;
  });
  if (categories === null) return null;

  return <CategoriesClient initialCategories={categories} />;
}
