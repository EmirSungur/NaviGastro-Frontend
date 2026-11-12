"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldAlert, Store, UserRound, UtensilsCrossed } from "lucide-react";
import type { SuperAdminStatsDto } from "@/services/backendTypes";
import { useAdminLang } from "@/lib/admin-i18n";

function Card({
  icon,
  label,
  value,
  hint,
  warn,
  href,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  warn?: boolean;
  href?: string;
}) {
  const className = `block rounded-xl border bg-card p-3 text-left ${warn ? "border-red-500/50" : "border-border"} ${
    href ? "transition-colors hover:border-accent/50 hover:bg-muted/40" : ""
  }`;
  const body = (
    <>
      <div className={`mb-1 flex items-center gap-1.5 text-xs ${warn ? "text-red-500" : "text-muted-foreground"}`}>
        {icon}
        {label}
      </div>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Özet kartları; restoran/kullanıcı/varsayılan şifre kartları tıklanınca ilgili sayfayı (filtreyle) açar. */
export default function StatsCards({ stats }: { stats: SuperAdminStatsDto }) {
  const { t, tf } = useAdminLang();
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Card
        icon={<Store size={14} />}
        label={t("sa_stat_restaurants")}
        value={String(stats.restaurants)}
        hint={tf("sa_stat_active", { n: stats.activeRestaurants })}
        href="/superadmin/restaurants"
      />
      <Card
        icon={<UserRound size={14} />}
        label={t("sa_stat_users")}
        value={String(stats.users)}
        hint={tf("sa_stat_active", { n: stats.activeUsers })}
        href="/superadmin/users"
      />
      <Card icon={<UtensilsCrossed size={14} />} label={t("sa_stat_products")} value={String(stats.products)} />
      <Card
        icon={<ShieldAlert size={14} />}
        label={t("sa_stat_default_pw")}
        value={String(stats.defaultPasswordAccounts)}
        hint={stats.defaultPasswordAccounts > 0 ? t("sa_stat_fix") : t("sa_stat_clean")}
        warn={stats.defaultPasswordAccounts > 0}
        href={stats.defaultPasswordAccounts > 0 ? "/superadmin/users?flag=defaultPassword" : undefined}
      />
    </div>
  );
}
