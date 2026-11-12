"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { ApiError } from "@/services/apiClient";
import { apiErrorText } from "@/lib/api-error-text";
import { useAdminLang, type AdminDictKey } from "@/lib/admin-i18n";

/** Süper admin formlarında ortak giriş kutusu stili. */
export const inputClass =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2";

/** Şifre kutusu: göster/gizle düğmeli. */
export function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  const { t } = useAdminLang();
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "••••••••"}
        autoComplete="new-password"
        className={`${inputClass} pr-10`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground"
        aria-label={visible ? t("sa_pw_hide") : t("sa_pw_show")}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-xs text-red-600">{message}</p> : null;
}

/**
 * Backend hata kodunu ilgili form alanına bağlar: mapping içinde olan kod o alanın altında, diğerleri "general" olarak
 * gösterilir. Metin her zaman kullanıcının dilinde üretilir.
 */
export function fieldErrorsFor<K extends string>(
  err: unknown,
  t: (key: AdminDictKey) => string,
  mapping: Record<string, K>,
): Partial<Record<K | "general", string>> {
  const message = apiErrorText(err, t);
  const code = err instanceof ApiError ? err.code : undefined;
  const field = code ? mapping[code] : undefined;
  return (field ? { [field]: message } : { general: message }) as Partial<Record<K | "general", string>>;
}
