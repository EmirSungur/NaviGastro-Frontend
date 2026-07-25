import { createClient } from "@/lib/supabase/server";
import { getRestaurantBySlugForAdmin } from "@/lib/restaurant-server";
import type { Settings } from "@/lib/types";
import QrClient from "@/components/admin/QrClient";

export const revalidate = 0;

export default async function AdminQrPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const restaurant = await getRestaurantBySlugForAdmin(supabase, slug);
  if (!restaurant) return null;

  const { data: settings } = await supabase
    .from("settings")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .maybeSingle();

  return <QrClient settings={(settings as Settings) ?? null} />;
}
