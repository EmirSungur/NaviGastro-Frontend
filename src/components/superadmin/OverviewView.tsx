"use client";

import Link from "next/link";
import { Rocket, Store, UserRound } from "lucide-react";
import type { SuperAdminUserDto } from "@/services/backendTypes";
import { useAdminLang } from "@/lib/admin-i18n";
import AttentionStrip from "./AttentionStrip";
import StatsCards from "./StatsCards";
import { useSuperAdminData } from "./SuperAdminShell";

function formatDate(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
}

/** Genel bakış: özet kartları, dikkat gerektirenler, son eklenen restoranlar ve son girişler. */
export default function OverviewView({ recentLogins }: { recentLogins: SuperAdminUserDto[] }) {
  const { t, tf, locale } = useAdminLang();
  const { stats, restaurants, openOnboarding } = useSuperAdminData();

  const recentRestaurants = [...restaurants]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
  const logins = recentLogins.filter((u) => u.lastLoginAt !== null);

  const card = "rounded-xl border border-border bg-card p-4";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{t("sa_overview_title")}</h1>
        <button
          onClick={openOnboarding}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          <Rocket size={16} /> {t("sa_new_customer")}
        </button>
      </div>

      <StatsCards stats={stats} />
      <AttentionStrip stats={stats} />

      <div className="grid gap-4 md:grid-cols-2">
        <section className={card}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t("sa_recent_restaurants")}</h2>
            <Link href="/superadmin/restaurants" className="text-xs text-accent hover:underline">
              {t("sa_view_all")}
            </Link>
          </div>
          {recentRestaurants.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("sa_no_restaurants")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {recentRestaurants.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/superadmin/restaurants?rq=${encodeURIComponent(r.slug)}`}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-muted"
                  >
                    <Store size={15} className="shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{r.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        /{r.slug} · {formatDate(r.createdAt, locale)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t("sa_recent_logins")}</h2>
            <Link href="/superadmin/users?sort=lastLogin&dir=desc" className="text-xs text-accent hover:underline">
              {t("sa_view_all")}
            </Link>
          </div>
          {logins.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("sa_no_logins_yet")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {logins.map((u) => (
                <li key={u.id}>
                  <Link
                    href={`/superadmin/users?q=${encodeURIComponent(u.email)}`}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-muted"
                  >
                    <UserRound size={15} className="shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{u.email}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {tf("sa_logged_in_at", { date: formatDate(u.lastLoginAt as string, locale) })}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
