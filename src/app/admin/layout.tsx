import type { ReactNode } from "react";
import { AdminLangProvider } from "@/lib/admin-i18n";

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <AdminLangProvider>{children}</AdminLangProvider>;
}
