import Image from "next/image";
import { Upload, Loader2, Eye, Crop, X, GripVertical } from "lucide-react";
import { useAdminLang } from "@/lib/admin-i18n";
import type { SettingsForm } from "./useSettingsForm";

export default function BannersTab({ form, active }: { form: SettingsForm; active: boolean }) {
  const { t } = useAdminLang();
  const {
    coverInputRef,
    welcomeInputRef,
    coverImages,
    setViewingCoverIndex,
    uploadingCover,
    coverDragIndex,
    coverOverIndex,
    coverGhostPos,
    coverTileRefs,
    coverSlideSeconds,
    setCoverSlideSeconds,
    welcomeImages,
    setViewingWelcomeIndex,
    uploadingWelcome,
    welcomeDragIndex,
    welcomeOverIndex,
    welcomeGhostPos,
    welcomeTileRefs,
    welcomeSlideSeconds,
    setWelcomeSlideSeconds,
    openCoverRecrop,
    openWelcomeRecrop,
    handleAddCoverClick,
    handleCoverChange,
    removeCoverImage,
    startCoverDrag,
    handleAddWelcomeClick,
    handleWelcomeChange,
    removeWelcomeImage,
    startWelcomeDrag,
  } = form;
  return (
    <div role="tabpanel" id="settings-panel-banners" aria-labelledby="settings-tab-banners" className={active ? "contents" : "hidden"}>
    <div>
      <p className="mb-1 text-sm font-medium">{t("settings_cover_images_title")}</p>
      <p className="mb-2 text-xs text-muted-foreground">{t("settings_cover_images_hint")}</p>
      <div className={`mb-2 grid grid-cols-2 gap-2 sm:grid-cols-3 ${coverDragIndex !== null ? "select-none" : ""}`}>
        {coverImages.map((url, i) => (
          <div
            key={url + i}
            ref={(el) => {
              coverTileRefs.current[i] = el;
            }}
            className={`group relative h-24 overflow-hidden rounded-xl border transition-opacity ${
              coverDragIndex === i
                ? "opacity-40"
                : coverDragIndex !== null && coverOverIndex === i
                  ? "border-accent shadow-[var(--shadow-glow)]"
                  : "border-border"
            }`}
            style={{ touchAction: coverDragIndex !== null ? "none" : undefined }}
          >
            <Image src={url} alt="" fill sizes="200px" className="object-cover" />
            <span className="absolute left-1.5 top-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-black/60 text-[11px] font-semibold text-white">
              {i + 1}
            </span>
            <span
              onPointerDown={() => startCoverDrag(i)}
              aria-label={t("settings_drag_to_reorder")}
              className="absolute right-1.5 top-1.5 z-10 flex size-5 cursor-grab touch-none items-center justify-center rounded-full bg-black/60 text-white active:cursor-grabbing"
            >
              <GripVertical size={13} />
            </span>
            <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
              <button
                onClick={() => setViewingCoverIndex(i)}
                aria-label={t("common_view")}
                className="rounded-lg bg-white/90 p-1.5 text-black"
              >
                <Eye size={14} />
              </button>
              <button
                onClick={() => openCoverRecrop(i)}
                aria-label={t("common_edit")}
                className="rounded-lg bg-white/90 p-1.5 text-black"
              >
                <Crop size={14} />
              </button>
              <button
                onClick={() => removeCoverImage(i)}
                aria-label={t("settings_remove")}
                className="rounded-lg bg-white/90 p-1.5 text-red-600"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ))}
        <button
          onClick={handleAddCoverClick}
          disabled={uploadingCover}
          className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-muted-foreground hover:border-accent/40 disabled:opacity-50"
        >
          {uploadingCover ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
          <span className="text-xs font-medium">{uploadingCover ? t("common_uploading") : t("settings_add_image")}</span>
        </button>
      </div>
      <input ref={coverInputRef} type="file" accept="image/*" hidden onChange={handleCoverChange} />
      {coverDragIndex !== null && coverGhostPos && coverImages[coverDragIndex] && (
        <div
          className="pointer-events-none fixed z-50 h-16 w-16 overflow-hidden rounded-xl border border-accent/50 opacity-90 shadow-[var(--shadow-glow)]"
          style={{ left: coverGhostPos.x + 16, top: coverGhostPos.y - 24 }}
        >
          <Image src={coverImages[coverDragIndex]} alt="" fill sizes="64px" className="object-cover" />
        </div>
      )}
    </div>

    {coverImages.length > 1 && (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">{t("settings_cover_slide_speed")}</label>
          <span className="text-sm text-muted-foreground">
            {coverSlideSeconds} {t("settings_seconds_short")}
          </span>
        </div>
        <input
          type="range"
          min={2}
          max={20}
          step={1}
          value={coverSlideSeconds}
          onChange={(e) => setCoverSlideSeconds(Number(e.target.value))}
          className="w-full accent-[var(--accent)]"
        />
        <p className="text-xs text-muted-foreground">{t("settings_cover_slide_speed_hint")}</p>
      </div>
    )}

    <div>
      <p className="mb-1 text-sm font-medium">{t("settings_welcome_title")}</p>
      <p className="mb-2 text-xs text-muted-foreground">{t("settings_welcome_hint")}</p>
      <div className={`mb-2 grid grid-cols-2 gap-2 sm:grid-cols-3 ${welcomeDragIndex !== null ? "select-none" : ""}`}>
        {welcomeImages.map((url, i) => (
          <div
            key={url + i}
            ref={(el) => {
              welcomeTileRefs.current[i] = el;
            }}
            className={`group relative h-24 overflow-hidden rounded-xl border transition-opacity ${
              welcomeDragIndex === i
                ? "opacity-40"
                : welcomeDragIndex !== null && welcomeOverIndex === i
                  ? "border-accent shadow-[var(--shadow-glow)]"
                  : "border-border"
            }`}
            style={{ touchAction: welcomeDragIndex !== null ? "none" : undefined }}
          >
            <Image src={url} alt="" fill sizes="200px" className="object-cover" />
            <span className="absolute left-1.5 top-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-black/60 text-[11px] font-semibold text-white">
              {i + 1}
            </span>
            <span
              onPointerDown={() => startWelcomeDrag(i)}
              aria-label={t("settings_drag_to_reorder")}
              className="absolute right-1.5 top-1.5 z-10 flex size-5 cursor-grab touch-none items-center justify-center rounded-full bg-black/60 text-white active:cursor-grabbing"
            >
              <GripVertical size={13} />
            </span>
            <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
              <button
                onClick={() => setViewingWelcomeIndex(i)}
                aria-label={t("common_view")}
                className="rounded-lg bg-white/90 p-1.5 text-black"
              >
                <Eye size={14} />
              </button>
              <button
                onClick={() => openWelcomeRecrop(i)}
                aria-label={t("common_edit")}
                className="rounded-lg bg-white/90 p-1.5 text-black"
              >
                <Crop size={14} />
              </button>
              <button
                onClick={() => removeWelcomeImage(i)}
                aria-label={t("settings_remove")}
                className="rounded-lg bg-white/90 p-1.5 text-red-600"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ))}
        <button
          onClick={handleAddWelcomeClick}
          disabled={uploadingWelcome}
          className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-muted-foreground hover:border-accent/40 disabled:opacity-50"
        >
          {uploadingWelcome ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
          <span className="text-xs font-medium">{uploadingWelcome ? t("common_uploading") : t("settings_add_image")}</span>
        </button>
      </div>
      <input ref={welcomeInputRef} type="file" accept="image/*" hidden onChange={handleWelcomeChange} />
      {welcomeDragIndex !== null && welcomeGhostPos && welcomeImages[welcomeDragIndex] && (
        <div
          className="pointer-events-none fixed z-50 h-16 w-16 overflow-hidden rounded-xl border border-accent/50 opacity-90 shadow-[var(--shadow-glow)]"
          style={{ left: welcomeGhostPos.x + 16, top: welcomeGhostPos.y - 24 }}
        >
          <Image src={welcomeImages[welcomeDragIndex]} alt="" fill sizes="64px" className="object-cover" />
        </div>
      )}
    </div>

    {welcomeImages.length > 1 && (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">{t("settings_welcome_slide_speed")}</label>
          <span className="text-sm text-muted-foreground">
            {welcomeSlideSeconds} {t("settings_seconds_short")}
          </span>
        </div>
        <input
          type="range"
          min={2}
          max={20}
          step={1}
          value={welcomeSlideSeconds}
          onChange={(e) => setWelcomeSlideSeconds(Number(e.target.value))}
          className="w-full accent-[var(--accent)]"
        />
        <p className="text-xs text-muted-foreground">{t("settings_welcome_slide_speed_hint")}</p>
      </div>
    )}
    </div>
  );
}
