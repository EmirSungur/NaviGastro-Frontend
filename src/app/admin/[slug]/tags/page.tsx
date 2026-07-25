import { createClient } from "@/lib/supabase/server";
import { getRestaurantBySlugForAdmin } from "@/lib/restaurant-server";
import type { Tag } from "@/lib/types";
import TagsClient from "@/components/admin/TagsClient";

export const revalidate = 0;

export default async function AdminTagsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const restaurant = await getRestaurantBySlugForAdmin(supabase, slug);
  if (!restaurant) return null;

  const { data } = await supabase
    .from("tags")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .order("sort_order", { ascending: true });

  return <TagsClient initialTags={(data as Tag[]) ?? []} />;
}
