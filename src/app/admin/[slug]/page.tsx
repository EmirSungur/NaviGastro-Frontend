import { createClient } from "@/lib/supabase/server";
import { getRestaurantBySlugForAdmin } from "@/lib/restaurant-server";
import type { Category } from "@/lib/types";
import CategoriesClient from "@/components/admin/CategoriesClient";

export const revalidate = 0;

export default async function AdminCategoriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const restaurant = await getRestaurantBySlugForAdmin(supabase, slug);
  if (!restaurant) return null;

  const { data } = await supabase
    .from("categories")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("sort_order", { ascending: true });

  return <CategoriesClient initialCategories={(data as Category[]) ?? []} />;
}
