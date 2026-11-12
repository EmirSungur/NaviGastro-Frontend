"use client";

import Link from "next/link";
import { CircleCheck, TriangleAlert } from "lucide-react";
import type { SuperAdminStatsDto } from "@/services/backendTypes";
import { useAdminLang } from "@/lib/admin-i18n";

/**
 * "Dikkat gerektirenler": bugün listeyi tek tek gezerek bulunan sorunları toplar. Her madde, ilgili sayfayı o filtreyle
 * açar. Sorun yoksa kısa bir "her şey yolunda" gösterir.
 */
export default function AttentionStrip({ stats }: { stats: SuperAdminStatsDto }) {
  const { tf, t } = useAdminLang();

  const items: { key: string; text: string; href: string }[] = [];
  if (stats.defaultPasswordAccounts > 0)
    items.push({
      key: "dpw",
      text: tf("sa_attn_default_pw", { n: stats.defaultPasswordAccounts }),
      href: "/superadmin/users?flag=defaultPassword",
    });
  if (stats.restaurantsWithoutAdmin > 0)
    items.push({
      key: "noadmin",
      text: tf("sa_attn_no_admin", { n: stats.restaurantsWithoutAdmin }),
      href: "/superadmin/restaurants?rf=noAdmin",
    });
  if (stats.restaurantsWithoutSettings > 0)
    items.push({
      key: "nosettings",
      text: tf("sa_attn_no_settings", { n: stats.restaurantsWithoutSettings }),
      href: "/superadmin/restaurants?rf=noSettings",
    });
  if (stats.usersNeverLoggedIn > 0)
    items.push({
      key: "never",
      text: tf("sa_attn_never_logged_in", { n: stats.usersNeverLoggedIn }),
      href: "/superadmin/users?flag=neverLoggedIn",
    });

  if (items.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
        <CircleCheck size={16} className="text-accent" /> {t("sa_attn_none")}
      </p>
    );
  }

  return (
    <section aria-label={t("sa_attn_title")} className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-amber-500">
        <TriangleAlert size={14} /> {t("sa_attn_title")}
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="rounded-full border border-amber-500/40 bg-card px-3 py-1 text-xs font-medium hover:border-amber-500 hover:bg-muted"
          >
            {item.text}
          </Link>
        ))}
      </div>
    </section>
  );
}
