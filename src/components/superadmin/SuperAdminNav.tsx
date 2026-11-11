"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck, Users } from "lucide-react";
import * as authService from "@/services/authService";
import { useAdminLang } from "@/lib/admin-i18n";
import LangSwitcher from "@/components/admin/LangSwitcher";

/** Restoran panelindeki AdminNav ile aynı görsel dili kullanır; tek sayfalıdır, dil seçici ortaktır. */
export default function SuperAdminNav({ email }: { email?: string | null }) {
  const router = useRouter();
  const { t } = useAdminLang();

  function handleLogout() {
    authService.logout();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      {/* Masaüstü kenar çubuğu */}
      <nav className="hidden w-56 border-r border-border glass md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col md:gap-1 md:overflow-y-auto md:p-4">
        <div className="mb-3 flex items-center gap-2 px-2">
          <Image src="/brand-logo.png" alt="" width={32} height={32} className="size-8 rounded-full object-cover" />
          <span className="font-bold tracking-tight">NaviGastro</span>
        </div>

        <div className="mb-3 flex items-center gap-2 rounded-lg border border-accent/40 px-3 py-2 text-xs font-semibold text-accent">
          <ShieldCheck size={15} />
          {t("sa_super_admin")}
        </div>

        <div className="mb-3 px-1">
          <LangSwitcher />
        </div>

        <span className="flex items-center gap-2.5 rounded-lg accent-gradient px-3 py-2 text-sm font-medium text-accent-foreground shadow-[var(--shadow-glow)]">
          <Users size={17} />
          {t("sa_users")}
        </span>

        <div className="mt-auto flex flex-col gap-2">
          {email && <p className="truncate px-3 text-xs text-muted-foreground">{email}</p>}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-muted"
          >
            <LogOut size={17} />
            {t("sa_logout")}
          </button>
        </div>
      </nav>

      {/* Mobil üst çubuk */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-border glass px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <Image src="/brand-logo.png" alt="" width={28} height={28} className="size-7 rounded-full object-cover" />
          <span className="font-bold tracking-tight">NaviGastro</span>
          <span className="flex items-center gap-1 rounded-full border border-accent/40 px-2 py-0.5 text-[10px] font-semibold text-accent">
            <ShieldCheck size={11} />
            {t("sa_super_admin")}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <LangSwitcher />
          <button onClick={handleLogout} aria-label={t("sa_logout")} className="text-red-500">
            <LogOut size={19} />
          </button>
        </div>
      </div>
    </>
  );
}
