import { createClient } from "@/lib/supabase/server";
import { getRestaurantBySlugForAdmin } from "@/lib/restaurant-server";
import type { Allergen, Category, Product, Tag } from "@/lib/types";
import ProductsClient from "@/components/admin/ProductsClient";

export const revalidate = 0;

export default async function AdminProductsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const restaurant = await getRestaurantBySlugForAdmin(supabase, slug);
  if (!restaurant) return null;

  const [{ data: products }, { data: categories }, { data: allergens }, { data: tags }] = await Promise.all([
    supabase.from("products").select("*").eq("restaurant_id", restaurant.id).order("sort_order", { ascending: true }),
    supabase.from("categories").select("*").eq("restaurant_id", restaurant.id).order("sort_order", { ascending: true }),
    supabase.from("allergens").select("*").eq("restaurant_id", restaurant.id).order("sort_order", { ascending: true }),
    supabase.from("tags").select("*").eq("restaurant_id", restaurant.id).order("sort_order", { ascending: true }),
  ]);

  return (
    <ProductsClient
      initialProducts={(products as Product[]) ?? []}
      categories={(categories as Category[]) ?? []}
      allergens={(allergens as Allergen[]) ?? []}
      tags={(tags as Tag[]) ?? []}
    />
  );
}
