import type { ReactNode } from "react";
import SuperAdminNav from "@/components/superadmin/SuperAdminNav";
import { AdminLangProvider, SUPERADMIN_LANG_STORAGE_KEY } from "@/lib/admin-i18n";
import { AppConfigProvider } from "@/lib/app-config";
import { getAppConfigServer } from "@/services/configService.server";

export const revalidate = 0;

export default async function SuperAdminLayout({ children }: { children: ReactNode }) {
  const config = await getAppConfigServer();
  return (
    <AppConfigProvider config={config}>
      <AdminLangProvider storageKey={SUPERADMIN_LANG_STORAGE_KEY}>
        <div className="min-h-screen bg-background text-foreground">
          <SuperAdminNav />
          <main className="px-4 pb-12 pt-[68px] md:px-8 md:pb-8 md:pl-64 md:pt-8">
            <div className="mx-auto max-w-4xl">{children}</div>
          </main>
        </div>
      </AdminLangProvider>
    </AppConfigProvider>
  );
}
