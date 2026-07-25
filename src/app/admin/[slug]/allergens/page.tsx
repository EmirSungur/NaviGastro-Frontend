import { createClient } from "@/lib/supabase/server";
import { getRestaurantBySlugForAdmin } from "@/lib/restaurant-server";
import type { Allergen } from "@/lib/types";
import AllergensClient from "@/components/admin/AllergensClient";

export const revalidate = 0;

export default async function AdminAllergensPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const restaurant = await getRestaurantBySlugForAdmin(supabase, slug);
  if (!restaurant) return null;

  const { data } = await supabase
    .from("allergens")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("sort_order", { ascending: true });

  return <AllergensClient initialAllergens={(data as Allergen[]) ?? []} />;
}
