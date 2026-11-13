"use client";

import { Check, Lock, LockOpen } from "lucide-react";
import ImageCropModal from "./ImageCropModal";
import ImageViewerModal from "@/components/shared/ImageViewerModal";
import { SETTINGS_TABS, TAB_LABEL_KEYS } from "./settings/settingsConstants";
import { useAdminLang } from "@/lib/admin-i18n";
import type { Settings } from "@/lib/types";
import { useSettingsForm } from "./settings/useSettingsForm";
import GeneralTab from "./settings/GeneralTab";
import AppearanceTab from "./settings/AppearanceTab";
import BannersTab from "./settings/BannersTab";
import ContactTab from "./settings/ContactTab";

export default function SettingsClient({ settings }: { settings: Settings | null }) {
  const form = useSettingsForm(settings);
  const { t } = useAdminLang();
  const {
    logoUrl,
    uploading,
    coverImages,
    setCoverEditIndex,
    viewingCoverIndex,
    setViewingCoverIndex,
    welcomeImages,
    setWelcomeEditIndex,
    viewingWelcomeIndex,
    setViewingWelcomeIndex,
    bgImageUrl,
    locked,
    setLocked,
    showLockButton,
    tab,
    setTab,
    saving,
    saved,
    error,
    cropTarget,
    setCropTarget,
    cropFile,
    setCropFile,
    recropUrl,
    setRecropUrl,
    viewingImage,
    setViewingImage,
    handleCropped,
    handleSave,
  } = form;

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("settings_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("settings_subtitle")}</p>
        </div>
        {showLockButton && (
          <button
            onClick={() => setLocked((v) => !v)}
            className={`flex min-w-[108px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
              locked ? "border-border" : "border-accent/50 text-accent"
            }`}
            title={locked ? t("common_lock_title_locked") : t("common_lock_title_unlocked")}
          >
            {locked ? <Lock size={15} /> : <LockOpen size={15} />}
            {locked ? t("common_locked") : t("common_unlocked")}
          </button>
        )}
      </div>

      <div role="tablist" aria-label={t("settings_title")} className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
        {SETTINGS_TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`settings-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`settings-panel-${id}`}
            onClick={() => setTab(id)}
            className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              tab === id ? "accent-gradient text-accent-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {t(TAB_LABEL_KEYS[id])}
          </button>
        ))}
      </div>

      <fieldset disabled={locked} className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6">
        <GeneralTab form={form} active={tab === "general"} />
        <AppearanceTab form={form} active={tab === "appearance"} />
        <BannersTab form={form} active={tab === "banners"} />
        <ContactTab form={form} active={tab === "contact"} />

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          onClick={handleSave}
          disabled={saving || uploading}
          className="flex items-center justify-center gap-2 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {saved ? <Check size={16} /> : null}
          {saving ? t("common_saving") : saved ? t("common_saved") : t("common_save")}
        </button>
      </fieldset>

      {(cropFile || recropUrl) && cropTarget && (
        <ImageCropModal
          source={cropFile ?? recropUrl!}
          // Oranlar menüdeki gerçek kapsayıcılardan ölçüldü: kapak ~345x195, karşılama ~345x686, arka plan telefon ekranı.
          aspect={cropTarget === "logo" ? 1 : cropTarget === "cover" ? 1.77 : cropTarget === "welcome" ? 0.5 : 9 / 19.5}
          roundedClassName={cropTarget === "logo" || cropTarget === "cover" ? "rounded-3xl" : "rounded-xl"}
          onCancel={() => {
            setCropFile(null);
            setRecropUrl(null);
            setCropTarget(null);
            setCoverEditIndex(null);
            setWelcomeEditIndex(null);
          }}
          onCropped={handleCropped}
        />
      )}

      {viewingImage && (
        <ImageViewerModal
          src={viewingImage === "logo" ? logoUrl : bgImageUrl}
          onClose={() => setViewingImage(null)}
          closeLabel={t("common_close")}
        />
      )}

      {viewingCoverIndex !== null && (
        <ImageViewerModal
          src={coverImages[viewingCoverIndex]}
          onClose={() => setViewingCoverIndex(null)}
          closeLabel={t("common_close")}
        />
      )}

      {viewingWelcomeIndex !== null && (
        <ImageViewerModal
          src={welcomeImages[viewingWelcomeIndex]}
          onClose={() => setViewingWelcomeIndex(null)}
          closeLabel={t("common_close")}
        />
      )}
    </div>
  );
}
