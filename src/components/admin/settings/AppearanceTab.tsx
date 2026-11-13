import { Upload, Loader2, Eye, Crop, X } from "lucide-react";
import { THEMES, CUSTOM_THEME_ID } from "@/lib/themes";
import { NAME_FONTS } from "@/lib/fonts";
import { BG_PRESETS } from "@/lib/bg-presets";
import ColorWheelPicker from "../ColorWheelPicker";
import { useAdminLang } from "@/lib/admin-i18n";
import type { SettingsForm } from "./useSettingsForm";

export default function AppearanceTab({ form, active }: { form: SettingsForm; active: boolean }) {
  const { t } = useAdminLang();
  const {
    bgInputRef,
    name,
    theme,
    setTheme,
    customColor,
    setCustomColor,
    pickingCustomColor,
    setPickingCustomColor,
    bgColor,
    setBgColor,
    pickingBgColor,
    setPickingBgColor,
    bgImageUrl,
    setBgImageUrl,
    uploadingBg,
    nameFont,
    setNameFont,
    activeNameFont,
    applyFontEverywhere,
    setApplyFontEverywhere,
    categoryCards,
    setCategoryCards,
    cardGlow,
    setCardGlow,
    setViewingImage,
    openRecrop,
    handleBgFileChange,
  } = form;
  return (
    <div role="tabpanel" id="settings-panel-appearance" aria-labelledby="settings-tab-appearance" className={active ? "contents" : "hidden"}>
    <div>
      <p className="mb-1 text-sm font-medium">{t("settings_theme_title")}</p>
      <p className="mb-3 text-xs text-muted-foreground">{t("settings_theme_hint")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {THEMES.map((themeOpt) => (
          <button
            key={themeOpt.id}
            onClick={() => setTheme(themeOpt.id)}
            title={themeOpt.description}
            className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
              theme === themeOpt.id ? "border-accent bg-muted" : "border-border hover:border-accent/40"
            }`}
          >
            <span
              className="h-8 w-full rounded-lg"
              style={{ background: `linear-gradient(120deg, ${themeOpt.accent}, ${themeOpt.accent2})` }}
            />
            <span className="flex items-center gap-1 text-xs font-medium">
              {themeOpt.tech && <span>⚡</span>}
              {themeOpt.label}
            </span>
          </button>
        ))}

        <div className="relative col-span-2 sm:col-span-3">
          <button
            type="button"
            onClick={() => {
              setTheme(CUSTOM_THEME_ID);
              setPickingCustomColor(true);
            }}
            title={t("settings_pick_custom_color")}
            className={`flex w-full flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
              theme === CUSTOM_THEME_ID ? "border-accent bg-muted" : "border-border hover:border-accent/40"
            }`}
          >
            <span
              className="h-8 w-full rounded-lg border border-border"
              style={{ background: customColor }}
            />
            <span className="text-xs font-medium">{t("settings_custom")}</span>
          </button>
          {pickingCustomColor && (
            <ColorWheelPicker
              value={customColor}
              onChange={setCustomColor}
              onClose={() => setPickingCustomColor(false)}
            />
          )}
        </div>
      </div>
    </div>

    <div>
      <p className="mb-1 text-sm font-medium">{t("settings_bg_title")}</p>
      <p className="mb-3 text-xs text-muted-foreground">{t("settings_bg_hint")}</p>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {BG_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setBgColor(p.color)}
            className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
              bgColor === p.color ? "border-accent bg-muted" : "border-border hover:border-accent/40"
            }`}
          >
            <span className="h-8 w-full rounded-lg border border-border" style={{ background: p.color }} />
            <span className="text-xs font-medium">{p.label}</span>
          </button>
        ))}

        <div className="relative col-span-2 sm:col-span-3">
          <button
            type="button"
            onClick={() => setPickingBgColor(true)}
            title={t("settings_pick_custom_color")}
            className={`flex w-full flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
              !BG_PRESETS.some((p) => p.color === bgColor) ? "border-accent bg-muted" : "border-border hover:border-accent/40"
            }`}
          >
            <span className="h-8 w-full rounded-lg border border-border" style={{ background: bgColor }} />
            <span className="text-xs font-medium">{t("settings_custom")}</span>
          </button>
          {pickingBgColor && (
            <ColorWheelPicker value={bgColor} onChange={setBgColor} onClose={() => setPickingBgColor(false)} />
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex flex-1 flex-col gap-2">
          <button
            onClick={() => bgInputRef.current?.click()}
            disabled={uploadingBg}
            className="flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium disabled:opacity-50"
          >
            {uploadingBg ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
            {uploadingBg ? t("common_uploading") : bgImageUrl ? t("settings_replace_image") : t("settings_upload_bg_image")}
          </button>
          {bgImageUrl && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setViewingImage("bg")}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
              >
                <Eye size={15} /> {t("common_view")}
              </button>
              <button
                onClick={() => openRecrop("bg")}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
              >
                <Crop size={15} /> {t("common_edit")}
              </button>
              <button
                onClick={() => setBgImageUrl("")}
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-red-600"
              >
                <X size={15} /> {t("settings_remove")}
              </button>
            </div>
          )}
        </div>
        <input ref={bgInputRef} type="file" accept="image/*" hidden onChange={handleBgFileChange} />
      </div>
    </div>

    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{t("settings_restaurant_name_font")}</label>
      <div className="flex items-center gap-3">
        <select
          value={nameFont}
          onChange={(e) => setNameFont(e.target.value)}
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        >
          {NAME_FONTS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
        <span className={`accent-gradient-text shrink-0 truncate text-lg ${activeNameFont.className}`}>
          {name || t("settings_restaurant_name")}
        </span>
      </div>
    </div>

    <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
      <div>
        <p className="text-sm font-medium">{t("settings_apply_font_everywhere")}</p>
        <p className="text-xs text-muted-foreground">{t("settings_apply_font_everywhere_hint")}</p>
      </div>
      <button
        onClick={() => setApplyFontEverywhere((v) => !v)}
        role="switch"
        aria-checked={applyFontEverywhere}
        className={`switch-track shrink-0 ${applyFontEverywhere ? "switch-track-on" : ""}`}
      >
        <span className="switch-knob" />
      </button>
    </div>

    <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
      <div>
        <p className="text-sm font-medium">{t("settings_category_cards")}</p>
        <p className="text-xs text-muted-foreground">{t("settings_category_cards_hint")}</p>
      </div>
      <button
        onClick={() => setCategoryCards((v) => !v)}
        role="switch"
        aria-checked={categoryCards}
        className={`switch-track shrink-0 ${categoryCards ? "switch-track-on" : ""}`}
      >
        <span className="switch-knob" />
      </button>
    </div>

    <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
      <div>
        <p className="text-sm font-medium">{t("settings_card_glow")}</p>
        <p className="text-xs text-muted-foreground">{t("settings_card_glow_hint")}</p>
      </div>
      <button
        onClick={() => setCardGlow((v) => !v)}
        role="switch"
        aria-checked={cardGlow}
        className={`switch-track shrink-0 ${cardGlow ? "switch-track-on" : ""}`}
      >
        <span className="switch-knob" />
      </button>
    </div>
    </div>
  );
}
