import type { ReactNode } from "react";
import { AdminLangProvider } from "@/lib/admin-i18n";
import { AppConfigProvider } from "@/lib/app-config";
import { getAppConfigServer } from "@/services/configService.server";

export const revalidate = 0;

export default async function AdminRootLayout({ children }: { children: ReactNode }) {
  const config = await getAppConfigServer();
  return (
    <AppConfigProvider config={config}>
      <AdminLangProvider>{children}</AdminLangProvider>
    </AppConfigProvider>
  );
}
