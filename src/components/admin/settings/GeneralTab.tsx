import Image from "next/image";
import type { Lang } from "@/lib/types";
import { Upload, Loader2, UtensilsCrossed, Eye, Crop } from "lucide-react";
import { CURRENCIES } from "./settingsConstants";
import { useAdminLang } from "@/lib/admin-i18n";
import type { SettingsForm } from "./useSettingsForm";

export default function GeneralTab({ form, active }: { form: SettingsForm; active: boolean }) {
  const { t } = useAdminLang();
  const {
    fileInputRef,
    name,
    setName,
    logoUrl,
    showLogoInMenu,
    setShowLogoInMenu,
    uploading,
    splashDurationMs,
    setSplashDurationMs,
    currency,
    setCurrency,
    defaultLanguage,
    setDefaultLanguage,
    setViewingImage,
    openRecrop,
    handleFileChange,
  } = form;
  return (
    <div role="tabpanel" id="settings-panel-general" aria-labelledby="settings-tab-general" className={active ? "contents" : "hidden"}>
    <div>
      <p className="mb-2 text-sm font-medium">{t("common_image")}</p>
      <p className="mb-2 text-xs text-muted-foreground">{t("settings_logo_hint")}</p>
      <div className="flex flex-wrap items-center gap-4">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt=""
            width={64}
            height={64}
            draggable={false}
            className="size-16 shrink-0 rounded-3xl border border-border object-cover"
          />
        ) : (
          <div className="flex size-16 shrink-0 items-center justify-center rounded-3xl bg-muted text-muted-foreground">
            <UtensilsCrossed size={24} />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium disabled:opacity-50"
          >
            {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
            {uploading ? t("common_uploading") : t("settings_upload_logo")}
          </button>
          {logoUrl && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setViewingImage("logo")}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
              >
                <Eye size={15} /> {t("common_view")}
              </button>
              <button
                onClick={() => openRecrop("logo")}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
              >
                <Crop size={15} /> {t("common_edit")}
              </button>
            </div>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
      </div>
    </div>

    <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
      <div>
        <p className="text-sm font-medium">{t("settings_show_logo_in_menu")}</p>
        <p className="text-xs text-muted-foreground">{t("settings_show_logo_in_menu_hint")}</p>
      </div>
      <button
        onClick={() => setShowLogoInMenu((v) => !v)}
        role="switch"
        aria-checked={showLogoInMenu}
        className={`switch-track shrink-0 ${showLogoInMenu ? "switch-track-on" : ""}`}
      >
        <span className="switch-knob" />
      </button>
    </div>

    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{t("settings_restaurant_name")}</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
      />
    </div>

    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
      <label className="text-sm font-medium">{t("settings_currency")}</label>
      <label className="text-sm font-medium">{t("settings_default_language")}</label>
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value)}
        className="w-full min-w-0 self-start rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
      >
        {CURRENCIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <select
        value={defaultLanguage}
        onChange={(e) => setDefaultLanguage(e.target.value as Lang)}
        className="w-full min-w-0 self-start rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
      >
        <option value="tr">Türkçe</option>
        <option value="en">English</option>
        <option value="ru">Русский</option>
        <option value="de">Deutsch</option>
      </select>
    </div>

    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">{t("settings_splash_duration")}</label>
        <span className="text-sm text-muted-foreground">
          {(splashDurationMs / 1000).toFixed(1)} {t("settings_seconds_short")}
        </span>
      </div>
      <input
        type="range"
        min={300}
        max={5000}
        step={100}
        value={splashDurationMs}
        onChange={(e) => setSplashDurationMs(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />
      <p className="text-xs text-muted-foreground">{t("settings_splash_duration_hint")}</p>
    </div>
    </div>
  );
}
