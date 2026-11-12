"use client";

import Link from "next/link";
import { ArrowLeft, Eye, Pencil, Store } from "lucide-react";
import { useEditLockBanner } from "@/lib/edit-lock";
import { useAdminLang } from "@/lib/admin-i18n";

/**
 * Süper admin bir restoran panelindeyken sayfanın en üstüne sabitlenen şerit (kaydırınca da görünür).
 * Solda süper admin ekranına dönüş, ortada "süper admin olarak bu restorandasın" bilgisi, sağda (yalnızca başkasının
 * restoranında) salt okunur / düzenleme anahtarı. Yüksekliği (3rem) layout'ta --sa-bar ile menü ve içerik konumuna eklenir.
 */
export default function SuperAdminViewBanner({
  restaurantName,
  superAdmin,
}: {
  restaurantName: string;
  superAdmin: boolean;
}) {
  const { superAdminView, editingEnabled, setEditingEnabled } = useEditLockBanner();
  const { t } = useAdminLang();

  if (!superAdmin) return null;
  const unlocked = superAdminView && editingEnabled;

  const segment = (active: boolean, danger = false) =>
    `flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
      active
        ? danger
          ? "bg-red-500 text-white shadow-sm"
          : "accent-gradient text-accent-foreground shadow-sm"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div
      role="region"
      aria-label={t("superadmin_viewing_prefix")}
      className={`fixed inset-x-0 top-0 z-50 h-12 border-b backdrop-blur-md ${
        unlocked ? "border-red-500/50 bg-red-500/10" : "border-border bg-card/90"
      }`}
    >
      {/* İnce vurgu çizgisi: şerit ile sayfa arasındaki ayrımı belirginleştirir */}
      <div className={`absolute inset-x-0 top-0 h-0.5 ${unlocked ? "bg-red-500" : "accent-gradient"}`} />

      <div className="flex h-full items-center gap-3 px-3 md:px-4">
        <Link
          href="/superadmin"
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1.5 text-xs font-semibold hover:border-accent/50 hover:text-accent sm:text-sm"
        >
          <ArrowLeft size={14} />
          <span>{t("sa_super_admin")}</span>
        </Link>

        <span className="hidden h-5 w-px bg-border sm:block" />

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <p className="flex min-w-0 items-center gap-1.5 truncate text-sm">
            <Store size={14} className="shrink-0 text-muted-foreground" />
            <span className="truncate font-semibold">{restaurantName}</span>
            <span className="hidden truncate text-muted-foreground lg:inline">
              {t("superadmin_viewing_suffix")}
            </span>
          </p>
        </div>

        {superAdminView && (
          <div
            role="group"
            className="flex shrink-0 items-center gap-0.5 rounded-lg border border-border bg-background/60 p-0.5"
            title={unlocked ? t("superadmin_editing_on_hint") : t("superadmin_editing_off_hint")}
          >
            <button
              onClick={() => setEditingEnabled(false)}
              aria-pressed={!editingEnabled}
              className={segment(!editingEnabled)}
              title={t("superadmin_switch_to_readonly")}
            >
              <Eye size={13} />
              <span className="hidden sm:inline">{t("superadmin_readonly")}</span>
            </button>
            <button
              onClick={() => setEditingEnabled(true)}
              aria-pressed={editingEnabled}
              className={segment(editingEnabled, true)}
              title={t("superadmin_unlock_to_edit")}
            >
              <Pencil size={13} />
              <span className="hidden sm:inline">{t("superadmin_editing_on")}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
