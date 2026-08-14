"use client";

import { useAdminLang } from "@/lib/admin-i18n";

export default function NoRestaurantMessage() {
  const { t } = useAdminLang();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-background px-6 text-center">
      <h1 className="text-xl font-bold">{t("admin_no_restaurant_title")}</h1>
      <p className="max-w-xs text-sm text-muted-foreground">{t("admin_no_restaurant_hint")}</p>
    </div>
  );
}
