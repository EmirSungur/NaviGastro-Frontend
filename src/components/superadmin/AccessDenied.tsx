"use client";

import { ShieldAlert } from "lucide-react";
import { useAdminLang } from "@/lib/admin-i18n";

/** Giriş yapmış ama süper admin olmayan kullanıcıya gösterilir. */
export default function AccessDenied() {
  const { t } = useAdminLang();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <ShieldAlert size={22} />
      </span>
      <h1 className="text-xl font-bold">{t("sa_denied_title")}</h1>
      <p className="max-w-xs text-sm text-muted-foreground">{t("sa_denied_body")}</p>
    </div>
  );
}
