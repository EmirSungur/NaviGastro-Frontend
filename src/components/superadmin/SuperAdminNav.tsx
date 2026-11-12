"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Settings, ShieldCheck, Store, Users } from "lucide-react";
import * as authService from "@/services/authService";
import { useAdminLang } from "@/lib/admin-i18n";
import { useSuperAdminData } from "./SuperAdminShell";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
  /** Bu bölümde dikkat gerektiren bir şey var (menüde küçük sarı nokta). */
  attention?: boolean;
  exact?: boolean;
}

/**
 * Süper admin gezinmesi. Masaüstünde sol menü (bölümler, "Yeni müşteri", restoran panellerine kısayollar);
 * mobilde üstte yatay gezinme. Aktif bölüm adresten belirlenir.
 */
export default function SuperAdminNav() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useAdminLang();
  const { stats } = useSuperAdminData();

  function handleLogout() {
    authService.logout();
    router.push("/admin/login");
    router.refresh();
  }

  const items: NavItem[] = [
    { href: "/superadmin", label: t("sa_nav_overview"), icon: <LayoutDashboard size={17} />, exact: true },
    {
      href: "/superadmin/users",
      label: t("sa_users"),
      icon: <Users size={17} />,
      count: stats.users,
      attention: stats.defaultPasswordAccounts + stats.usersNeverLoggedIn > 0,
    },
    {
      href: "/superadmin/restaurants",
      label: t("sa_restaurants"),
      icon: <Store size={17} />,
      count: stats.restaurants,
      attention: stats.restaurantsWithoutAdmin + stats.restaurantsWithoutSettings > 0,
    },
    { href: "/superadmin/settings", label: t("sa_nav_settings"), icon: <Settings size={17} /> },
  ];

  const isActive = (item: NavItem) => (item.exact ? pathname === item.href : pathname.startsWith(item.href));

  const linkClass = (active: boolean) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
      active
        ? "accent-gradient text-accent-foreground shadow-[var(--shadow-glow)]"
        : "text-muted-foreground hover:bg-muted hover:text-foreground"
    }`;

  const dot = (
    <span
      className="size-2 shrink-0 rounded-full bg-amber-500"
      title={t("sa_attn_title")}
      role="img"
      aria-label={t("sa_attn_title")}
    />
  );

  return (
    <>
      {/* Masaüstü kenar çubuğu */}
      <nav
        aria-label={t("sa_nav_label")}
        className="hidden w-56 border-r border-border glass md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col md:gap-1 md:overflow-y-auto md:p-4"
      >
        <div className="mb-3 flex items-center gap-2 px-2">
          <Image src="/brand-logo.png" alt="" width={32} height={32} className="size-8 rounded-full object-cover" />
          <span className="font-bold tracking-tight">NaviGastro</span>
        </div>

        <div className="mb-3 flex items-center gap-2 rounded-lg border border-accent/40 px-3 py-2 text-xs font-semibold text-accent">
          <ShieldCheck size={15} />
          {t("sa_super_admin")}
        </div>

        {items.map((item) => (
          <Link key={item.href} href={item.href} className={linkClass(isActive(item))} aria-current={isActive(item) ? "page" : undefined}>
            {item.icon}
            <span className="flex-1">{item.label}</span>
            {item.attention && dot}
            {item.count !== undefined && <span className="text-xs opacity-70">{item.count}</span>}
          </Link>
        ))}

        <div className="mt-auto flex flex-col gap-2">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-muted"
          >
            <LogOut size={17} />
            {t("sa_logout")}
          </button>
        </div>
      </nav>

      {/* Mobil üst çubuk: marka + dil + çıkış; altında yatay gezinme */}
      <div className="fixed inset-x-0 top-0 z-30 border-b border-border glass md:hidden">
        <div className="flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Image src="/brand-logo.png" alt="" width={28} height={28} className="size-7 rounded-full object-cover" />
            <span className="font-bold tracking-tight">NaviGastro</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleLogout} aria-label={t("sa_logout")} className="text-red-500">
              <LogOut size={19} />
            </button>
          </div>
        </div>
        <nav aria-label={t("sa_nav_label")} className="flex items-center gap-1 overflow-x-auto px-3 pb-2">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item) ? "page" : undefined}
              className={`${linkClass(isActive(item))} shrink-0 !px-2.5 !py-1.5 text-xs`}
            >
              {item.icon}
              {item.label}
              {item.attention && dot}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
