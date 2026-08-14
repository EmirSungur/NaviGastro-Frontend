"use client";

import Link from "next/link";
import { ArrowLeft, Lock, LockOpen, ShieldCheck } from "lucide-react";
import { useEditLockBanner } from "@/lib/edit-lock";

/**
 * Süper admin başkasının restoranını görüntülerken panelin üstünde çıkar.
 * Düzenleme kilidi burada: açılana kadar sayfalardaki tüm değiştirme işlemleri kapalı.
 */
export default function SuperAdminViewBanner({ restaurantName }: { restaurantName: string }) {
  const { superAdminView, editingEnabled, setEditingEnabled } = useEditLockBanner();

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
          Süper admin olarak <span className="text-accent">{restaurantName}</span> restoranını görüntülüyorsunuz
        </p>
        <p className="text-xs text-muted-foreground">
          {editingEnabled
            ? "Düzenleme açık — yaptığınız değişiklikler müşterinin menüsüne doğrudan yansır."
            : "Salt okunur moddasınız. Değişiklik yapmak için düzenlemeyi açın."}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/superadmin"
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
        >
          <ArrowLeft size={15} />
          Panele dön
        </Link>
        <button
          onClick={() => setEditingEnabled(!editingEnabled)}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
            editingEnabled ? "border-red-500/50 text-red-500" : "border-accent/50 text-accent"
          }`}
          title={editingEnabled ? "Salt okunur moda dön" : "Değişiklik yapmak için kilidi aç"}
        >
          {editingEnabled ? <LockOpen size={15} /> : <Lock size={15} />}
          {editingEnabled ? "Düzenleme açık" : "Salt okunur"}
        </button>
      </div>
    </div>
  );
}
