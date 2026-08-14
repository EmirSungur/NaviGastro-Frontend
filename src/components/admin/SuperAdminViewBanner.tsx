"use client";

import Link from "next/link";
import { ArrowLeft, Lock, LockOpen, ShieldCheck } from "lucide-react";
import { useEditLockBanner } from "@/lib/edit-lock";
import { useAdminLang } from "@/lib/admin-i18n";

/**
 * Süper admin başkasının restoranını görüntülerken panelin üstünde çıkar.
 * Düzenleme kilidi burada: açılana kadar sayfalardaki tüm değiştirme işlemleri kapalı.
 */
export default function SuperAdminViewBanner({ restaurantName }: { restaurantName: string }) {
  const { superAdminView, editingEnabled, setEditingEnabled } = useEditLockBanner();
  const { t } = useAdminLang();

  if (!superAdminView) return null;

  return (
    <div
      className={`mb-5 flex flex-wrap items-center gap-3 rounded-xl border p-3 ${
        editingEnabled ? "border-red-500/50 bg-red-500/10" : "border-accent/40 bg-muted"
      }`}
    >
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
          editingEnabled ? "bg-red-500/20 text-red-500" : "accent-gradient text-accent-foreground"
        }`}
      >
        {editingEnabled ? <LockOpen size={17} /> : <ShieldCheck size={17} />}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {t("superadmin_viewing_prefix")} <span className="text-accent">{restaurantName}</span>{" "}
          {t("superadmin_viewing_suffix")}
        </p>
        <p className="text-xs text-muted-foreground">
          {editingEnabled ? t("superadmin_editing_on_hint") : t("superadmin_editing_off_hint")}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/superadmin"
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
        >
          <ArrowLeft size={15} />
          {t("superadmin_back_to_panel")}
        </Link>
        <button
          onClick={() => setEditingEnabled(!editingEnabled)}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
            editingEnabled ? "border-red-500/50 text-red-500" : "border-accent/50 text-accent"
          }`}
          title={editingEnabled ? t("superadmin_switch_to_readonly") : t("superadmin_unlock_to_edit")}
        >
          {editingEnabled ? <LockOpen size={15} /> : <Lock size={15} />}
          {editingEnabled ? t("superadmin_editing_on") : t("superadmin_readonly")}
        </button>
      </div>
    </div>
  );
}
