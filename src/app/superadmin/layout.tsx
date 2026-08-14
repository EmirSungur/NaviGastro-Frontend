import type { ReactNode } from "react";
import SuperAdminNav from "@/components/superadmin/SuperAdminNav";

export const revalidate = 0;

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SuperAdminNav />
      <main className="px-4 pb-12 pt-[68px] md:px-8 md:pb-8 md:pl-64 md:pt-8">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
