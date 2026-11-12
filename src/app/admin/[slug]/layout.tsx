import type { ReactNode } from "react";
import AdminNav from "@/components/admin/AdminNav";
import SuperAdminViewBanner from "@/components/admin/SuperAdminViewBanner";
import AccessDeniedMessage from "@/components/admin/AccessDeniedMessage";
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
    return <AccessDeniedMessage />;
  }

  const settings = await settingsService.getForAdminServer(slug).catch((err) => {
    if (err instanceof ApiError) return null;
    throw err;
  });

  const theme = getTheme(settings?.theme, settings?.themeCustomColor);
  const bgStyle = {
    ...themeCssVars(theme),
    ...(restaurant.superAdmin ? { ["--sa-bar" as string]: "3rem" } : {}),
    ...(settings?.menuBgColor ? surfaceTokensFromBackground(settings.menuBgColor) : {}),
    ...(settings?.menuBgImageUrl
      ? {
          backgroundImage: `url(${settings.menuBgImageUrl})`,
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
          <SuperAdminViewBanner restaurantName={restaurant.name} superAdmin={restaurant.superAdmin} />
          <AdminNav />
          <main className="px-4 pb-24 pt-[calc(68px+var(--sa-bar,0px))] md:px-8 md:pb-8 md:pl-64 md:pt-[calc(2rem+var(--sa-bar,0px))]">
            <div className="mx-auto max-w-4xl">
              {children}
            </div>
          </main>
        </div>
      </EditLockProvider>
    </RestaurantProvider>
  );
}
