"use client";

import { useAdminLang } from "@/lib/admin-i18n";

export default function SelectRestaurantHeader() {
  const { t } = useAdminLang();
  return (
    <div className="text-center">
      <h1 className="text-xl font-bold">{t("admin_select_restaurant_title")}</h1>
      <p className="text-sm text-muted-foreground">{t("admin_select_restaurant_hint")}</p>
    </div>
  );
}
