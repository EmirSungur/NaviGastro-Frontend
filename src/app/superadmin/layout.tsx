import type { ReactNode } from "react";
import AccessDenied from "@/components/superadmin/AccessDenied";
import SuperAdminShell from "@/components/superadmin/SuperAdminShell";
import { AdminLangProvider, SUPERADMIN_LANG_STORAGE_KEY } from "@/lib/admin-i18n";
import { AppConfigProvider } from "@/lib/app-config";
import { ApiError } from "@/services/apiClient";
import { getAppConfigServer } from "@/services/configService.server";
import * as superAdminService from "@/services/superAdminService.server";

export const revalidate = 0;

export default async function SuperAdminLayout({ children }: { children: ReactNode }) {
  const config = await getAppConfigServer();

  // Menüdeki sayaçlar, restoran kısayolları ve tüm sayfaların ortak verisi bir kez burada okunur.
  let data: Awaited<ReturnType<typeof loadShellData>> | null = null;
  try {
    data = await loadShellData();
  } catch (err) {
    // Backend 403 döndüyse kullanıcı giriş yapmış ama süper admin değil.
    if (!(err instanceof ApiError && (err.status === 403 || err.status === 401))) throw err;
  }

  return (
    <AppConfigProvider config={config}>
      <AdminLangProvider storageKey={SUPERADMIN_LANG_STORAGE_KEY}>
        {data ? (
          <SuperAdminShell
            initialStats={data.stats}
            initialRestaurants={data.restaurants}
            initialOptions={data.options}
          >
            {children}
          </SuperAdminShell>
        ) : (
          <div className="min-h-screen bg-background px-4 text-foreground">
            <AccessDenied />
          </div>
        )}
      </AdminLangProvider>
    </AppConfigProvider>
  );
}

async function loadShellData() {
  const [stats, restaurants, options] = await Promise.all([
    superAdminService.getStatsServer(),
    superAdminService.listRestaurantsServer(),
    superAdminService.listUserOptionsServer(),
  ]);
  return { stats, restaurants, options };
}
