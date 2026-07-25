import type { ReactNode } from "react";
import AdminNav from "@/components/admin/AdminNav";
import { createClient } from "@/lib/supabase/server";
import { getTheme, themeCssVars, surfaceTokensFromBackground } from "@/lib/themes";
import { getRestaurantBySlugForAdmin } from "@/lib/restaurant-server";
import { RestaurantProvider } from "@/lib/restaurant-context";
import type { Settings } from "@/lib/types";

export const revalidate = 0;

export default async function AdminRestaurantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const restaurant = await getRestaurantBySlugForAdmin(supabase, slug);

  if (!restaurant) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Bu restorana erişiminiz yok</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Bu restoran bulunamadı veya hesabınız bu restoranın yöneticisi olarak tanımlanmamış.
        </p>
      </div>
    );
  }

  const { data: settings } = await supabase
    .from("settings")
    .select("theme, theme_custom_color, menu_bg_color, menu_bg_image_url")
    .eq("restaurant_id", restaurant.id)
    .maybeSingle();
  const s = settings as Pick<
    Settings,
    "theme" | "theme_custom_color" | "menu_bg_color" | "menu_bg_image_url"
  > | null;
  const theme = getTheme(s?.theme, s?.theme_custom_color);
  const bgStyle = {
    ...themeCssVars(theme),
    ...(s?.menu_bg_color ? surfaceTokensFromBackground(s.menu_bg_color) : {}),
    ...(s?.menu_bg_image_url
      ? {
          backgroundImage: `url(${s.menu_bg_image_url})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
        }
      : {}),
  };

  return (
    <RestaurantProvider restaurant={restaurant}>
      <div className="min-h-screen bg-background text-foreground" style={bgStyle}>
        <AdminNav />
        <main className="px-4 pb-24 pt-[68px] md:px-8 md:pb-8 md:pl-64 md:pt-8">
          <div className="mx-auto max-w-4xl">{children}</div>
        </main>
      </div>
    </RestaurantProvider>
  );
}
