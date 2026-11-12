"use client";

import { useState } from "react";
import * as superAdminService from "@/services/superAdminService";
import { useAdminLang } from "@/lib/admin-i18n";
import { useAppConfig } from "@/lib/app-config";
import { useConfirm } from "./ConfirmDialog";
import Drawer from "./Drawer";
import { FieldError, PasswordInput, fieldErrorsFor, inputClass } from "./FormParts";
import { useToast } from "./Toast";

type FieldKey = "name" | "slug" | "email" | "username" | "password";

interface FormState {
  name: string;
  slug: string;
  email: string;
  username: string;
  password: string;
}

const EMPTY: FormState = { name: "", slug: "", email: "", username: "", password: "" };

/** Yeni müşteri: restoran + yönetici hesabı tek adımda. Biri başarısız olursa hiçbiri oluşmaz (backend tek işlemde yapar). */
function OnboardingForm({ onClose, onDone }: { onClose: () => void; onDone: () => Promise<void> }) {
  const { t, tf } = useAdminLang();
  const toast = useToast();
  const appConfig = useAppConfig();
  const minPassword = appConfig?.passwordMinLength;
  const [confirm, dialog] = useConfirm();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldKey | "general", string>>>({});
  const [busy, setBusy] = useState(false);

  function set(field: FieldKey, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  }

  async function submit() {
    const next: Partial<Record<FieldKey, string>> = {};
    if (!form.name.trim()) next.name = t("sa_rest_name_required");
    if (!form.email.trim()) next.email = t("sa_email_required");
    if (!form.password.trim()) next.password = t("sa_pw_required");
    else if (minPassword !== undefined && form.password.trim().length < minPassword)
      next.password = tf("err_password_too_short", { min: minPassword });
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const ok = await confirm({
      title: t("sa_onboard_confirm_title"),
      message: tf("sa_onboard_confirm_msg", { name: form.name.trim(), email: form.email.trim() }),
      confirmLabel: t("sa_create"),
    });
    if (!ok) return;

    setBusy(true);
    setErrors({});
    try {
      await superAdminService.onboard({
        restaurantName: form.name.trim(),
        slug: form.slug.trim().toLowerCase() || null,
        adminEmail: form.email.trim(),
        adminUsername: form.username.trim() || null,
        adminPassword: form.password.trim(),
      });
      toast.success(tf("sa_toast_onboarded", { name: form.name.trim(), email: form.email.trim() }));
      await onDone();
      onClose();
    } catch (err) {
      setErrors(
        fieldErrorsFor<FieldKey>(err, t, {
          EMAIL_TAKEN: "email",
          USERNAME_TAKEN: "username",
          SLUG_TAKEN: "slug",
          SLUG_INVALID: "slug",
          SLUG_RESERVED: "slug",
          PASSWORD_REQUIRED: "password",
          PASSWORD_TOO_SHORT: "password",
        }),
      );
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {dialog}
      <p className="text-sm text-muted-foreground">{t("sa_onboard_desc")}</p>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("sa_onboard_restaurant")}
        </legend>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ob-name" className="text-xs font-medium text-muted-foreground">
            {t("sa_label_rest_name")}
          </label>
          <input
            id="ob-name"
            autoFocus
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            onBlur={() => {
              const name = form.name.trim();
              if (!name || form.slug) return;
              superAdminService
                .suggestSlug(name)
                .then((slug) => setForm((f) => (f.slug ? f : { ...f, slug })))
                .catch(() => {});
            }}
            className={inputClass}
          />
          <FieldError message={errors.name} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ob-slug" className="text-xs font-medium text-muted-foreground">
            {t("sa_label_slug")}
          </label>
          <input
            id="ob-slug"
            value={form.slug}
            onChange={(e) => set("slug", e.target.value)}
            placeholder={t("sa_slug_placeholder")}
            className={inputClass}
          />
          <p className="text-xs text-muted-foreground">{t("sa_slug_hint")}</p>
          <FieldError message={errors.slug} />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("sa_onboard_admin")}
        </legend>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ob-email" className="text-xs font-medium text-muted-foreground">
            {t("sa_label_email")}
          </label>
          <input
            id="ob-email"
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="name@example.com"
            className={inputClass}
          />
          <FieldError message={errors.email} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ob-username" className="text-xs font-medium text-muted-foreground">
            {t("sa_label_username")}
          </label>
          <input
            id="ob-username"
            value={form.username}
            onChange={(e) => set("username", e.target.value)}
            placeholder="username"
            className={inputClass}
          />
          <FieldError message={errors.username} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ob-password" className="text-xs font-medium text-muted-foreground">
            {t("sa_label_password")}
          </label>
          <PasswordInput id="ob-password" value={form.password} onChange={(v) => set("password", v)} />
          {minPassword !== undefined && (
            <p className="text-xs text-muted-foreground">{tf("sa_pw_min_hint", { min: minPassword })}</p>
          )}
          <FieldError message={errors.password} />
        </div>
      </fieldset>

      <FieldError message={errors.general} />
      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={submit}
          className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {busy ? t("sa_saving") : t("sa_create")}
        </button>
        <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
          {t("sa_cancel")}
        </button>
      </div>
    </div>
  );
}

export default function OnboardingDrawer({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => Promise<void>;
}) {
  const { t } = useAdminLang();
  return (
    <Drawer open={open} title={t("sa_onboard_title")} onClose={onClose}>
      <OnboardingForm onClose={onClose} onDone={onDone} />
    </Drawer>
  );
}
