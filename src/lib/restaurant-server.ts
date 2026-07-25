import type { SupabaseClient } from "@supabase/supabase-js";

export interface RestaurantSummary {
  id: string;
  slug: string;
  name: string;
}

export async function getRestaurantsForCurrentUser(supabase: SupabaseClient): Promise<RestaurantSummary[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: memberships } = await supabase
    .from("restaurant_admins")
    .select("restaurant_id")
    .eq("user_id", user.id);

  const ids = (memberships ?? []).map((m) => (m as { restaurant_id: string }).restaurant_id);
  if (ids.length === 0) return [];

  const { data: restaurants } = await supabase.from("restaurants").select("id, slug, name").in("id", ids);
  return (restaurants as RestaurantSummary[] | null) ?? [];
}

/**
 * Resolves a restaurant by slug AND verifies the current user is an admin
 * of it. Returns null if the restaurant doesn't exist, the user isn't
 * logged in, or the user isn't a member — callers should treat all three
 * the same way (show an unauthorized/not-found state).
 */
export async function getRestaurantBySlugForAdmin(
  supabase: SupabaseClient,
  slug: string,
): Promise<RestaurantSummary | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id, slug, name")
    .eq("slug", slug)
    .maybeSingle();
  if (!restaurant) return null;

  const { data: membership } = await supabase
    .from("restaurant_admins")
    .select("user_id")
    .eq("restaurant_id", (restaurant as RestaurantSummary).id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) return null;

  return restaurant as RestaurantSummary;
}
