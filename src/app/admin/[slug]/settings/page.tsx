import { createClient } from "@/lib/supabase/server";
import { getRestaurantBySlugForAdmin } from "@/lib/restaurant-server";
import type { Settings } from "@/lib/types";
import SettingsClient from "@/components/admin/SettingsClient";

export const revalidate = 0;

export default async function AdminSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const restaurant = await getRestaurantBySlugForAdmin(supabase, slug);
  if (!restaurant) return null;

  const { data } = await supabase.from("settings").select("*").eq("restaurant_id", restaurant.id).maybeSingle();

  return <SettingsClient settings={(data as Settings) ?? null} />;
}
