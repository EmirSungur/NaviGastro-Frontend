import type { ReactNode } from "react";
import AdminNav from "@/components/admin/AdminNav";
import SuperAdminViewBanner from "@/components/admin/SuperAdminViewBanner";
import { getTheme, themeCssVars, surfaceTokensFromBackground } from "@/lib/themes";
import { EditLockProvider } from "@/lib/edit-lock";
import { RestaurantProvider } from "@/lib/restaurant-context";
import * as restaurantService from "@/services/restaurantService.server";
import * as settingsService from "@/services/settingsService.server";
import { ApiError } from "@/services/apiClient";

export const revalidate = 0;

export default async function AdminRestaurantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Erişim kontrolü backend'de: kendi restoranı olabilir ya da süper admin olarak
  // görüntülüyor olabilir. Yetki yoksa 403 gelir.
  const restaurant = await restaurantService.getAccessServer(slug).catch((err) => {
    if (err instanceof ApiError) return null;
    throw err;
  });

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

  const settings = await settingsService.getForAdminServer(slug).catch((err) => {
    if (err instanceof ApiError) return null;
    throw err;
  });

  const theme = getTheme(settings?.theme, settings?.theme_custom_color);
  const bgStyle = {
    ...themeCssVars(theme),
    ...(settings?.menu_bg_color ? surfaceTokensFromBackground(settings.menu_bg_color) : {}),
    ...(settings?.menu_bg_image_url
      ? {
          backgroundImage: `url(${settings.menu_bg_image_url})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundAttachment: "fixed",
        }
      : {}),
  };

  return (
    <RestaurantProvider restaurant={restaurant}>
      <EditLockProvider superAdminView={restaurant.superAdminView}>
        <div className="min-h-screen bg-background text-foreground" style={bgStyle}>
          <AdminNav />
          <main className="px-4 pb-24 pt-[68px] md:px-8 md:pb-8 md:pl-64 md:pt-8">
            <div className="mx-auto max-w-4xl">
              <SuperAdminViewBanner restaurantName={restaurant.name} />
              {children}
            </div>
          </main>
        </div>
      </EditLockProvider>
    </RestaurantProvider>
  );
}
