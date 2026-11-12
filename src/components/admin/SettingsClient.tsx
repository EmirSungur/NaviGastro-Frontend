"use client";

import { apiErrorText } from "@/lib/api-error-text";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import * as settingsService from "@/services/settingsService";
import * as uploadService from "@/services/uploadService";
import type { Lang, Settings } from "@/lib/types";
import { Upload, Loader2, Check, UtensilsCrossed, Eye, Crop, X, GripVertical, Lock, LockOpen, Plus, Trash2 } from "lucide-react";
import ImageCropModal from "./ImageCropModal";
import ImageViewerModal from "@/components/shared/ImageViewerModal";
import { THEMES, CUSTOM_THEME_ID } from "@/lib/themes";
import { NAME_FONTS, getNameFont } from "@/lib/fonts";
import { BG_PRESETS } from "@/lib/bg-presets";
import { useRestaurant } from "@/lib/restaurant-context";
import { imageTooLarge, imageTooLargeText } from "@/lib/upload-limits";
import { useAppConfig } from "@/lib/app-config";
import ColorWheelPicker from "./ColorWheelPicker";
import { useAdminLang } from "@/lib/admin-i18n";
import { useEditLock } from "@/lib/edit-lock";

const DEFAULT_CUSTOM_COLOR = "#10b981";
const DEFAULT_BG_COLOR = "#0a0e0f";

type CropTarget = "logo" | "cover" | "bg" | "welcome";
type ViewTarget = "logo" | "bg";

const CURRENCIES = ["TRY", "USD", "EUR", "GBP"];

/** key yalnızca liste satırı kimliği, kaydedilmez. */
interface ReasonDraft {
  key: string;
  id: string;
  category: string;
  name: Record<string, string>;
}
const MAX_REASONS = 12;
const REASON_CATEGORIES = ["service", "food", "speed"] as const;
const REASON_CATEGORY_LABEL_KEYS = {
  service: "settings_feedback_cat_service",
  food: "settings_feedback_cat_food",
  speed: "settings_feedback_cat_speed",
} as const;
let reasonCounter = 0;

type SettingsTab = "general" | "appearance" | "banners" | "contact";
const SETTINGS_TABS: SettingsTab[] = ["general", "appearance", "banners", "contact"];
const TAB_LABEL_KEYS = {
  general: "settings_tab_general",
  appearance: "settings_tab_appearance",
  banners: "settings_tab_banners",
  contact: "settings_tab_contact",
} as const;

export default function SettingsClient({ settings }: { settings: Settings | null }) {
  const router = useRouter();
  const restaurant = useRestaurant();
  const { t } = useAdminLang();
  const appConfig = useAppConfig();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const welcomeInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(settings?.name ?? "");
  const [logoUrl, setLogoUrl] = useState(settings?.logoUrl ?? "");
  const [showLogoInMenu, setShowLogoInMenu] = useState(settings?.showLogoInMenu ?? true);
  const [uploading, setUploading] = useState(false);
  const [coverImages, setCoverImages] = useState<string[]>(
    settings?.coverImages && settings.coverImages.length > 0
      ? settings.coverImages
      : settings?.coverImageUrl
        ? [settings.coverImageUrl]
        : [],
  );
  const [coverEditIndex, setCoverEditIndex] = useState<number | null>(null);
  const [viewingCoverIndex, setViewingCoverIndex] = useState<number | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverDragIndex, setCoverDragIndex] = useState<number | null>(null);
  const [coverOverIndex, setCoverOverIndex] = useState<number | null>(null);
  const [coverGhostPos, setCoverGhostPos] = useState<{ x: number; y: number } | null>(null);
  const coverTileRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [coverSlideSeconds, setCoverSlideSeconds] = useState(settings?.coverSlideSeconds ?? 5);
  const [welcomeImages, setWelcomeImages] = useState<string[]>(settings?.welcomeImages ?? []);
  const [welcomeEditIndex, setWelcomeEditIndex] = useState<number | null>(null);
  const [viewingWelcomeIndex, setViewingWelcomeIndex] = useState<number | null>(null);
  const [uploadingWelcome, setUploadingWelcome] = useState(false);
  const [welcomeDragIndex, setWelcomeDragIndex] = useState<number | null>(null);
  const [welcomeOverIndex, setWelcomeOverIndex] = useState<number | null>(null);
  const [welcomeGhostPos, setWelcomeGhostPos] = useState<{ x: number; y: number } | null>(null);
  const welcomeTileRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [welcomeSlideSeconds, setWelcomeSlideSeconds] = useState(settings?.welcomeSlideSeconds ?? 5);
  const [splashDurationMs, setSplashDurationMs] = useState(settings?.splashDurationMs ?? 800);
  const [currency, setCurrency] = useState(settings?.currency ?? "TRY");
  const [defaultLanguage, setDefaultLanguage] = useState<Lang>(settings?.defaultLanguage ?? "tr");
  const [theme, setTheme] = useState(settings?.theme ?? "emerald");
  const [customColor, setCustomColor] = useState(settings?.themeCustomColor ?? DEFAULT_CUSTOM_COLOR);
  const [pickingCustomColor, setPickingCustomColor] = useState(false);
  const [bgColor, setBgColor] = useState(settings?.menuBgColor ?? DEFAULT_BG_COLOR);
  const [pickingBgColor, setPickingBgColor] = useState(false);
  const [bgImageUrl, setBgImageUrl] = useState(settings?.menuBgImageUrl ?? "");
  const [uploadingBg, setUploadingBg] = useState(false);
  const [nameFont, setNameFont] = useState(settings?.nameFont ?? "default");
  const activeNameFont = getNameFont(nameFont);
  const [applyFontEverywhere, setApplyFontEverywhere] = useState(settings?.applyFontEverywhere ?? false);
  const [categoryCards, setCategoryCards] = useState(settings?.categoryCards ?? false);
  const [cardGlow, setCardGlow] = useState(settings?.cardGlow ?? true);
  const [googleReviewUrl, setGoogleReviewUrl] = useState(settings?.googleReviewUrl ?? "");
  const [feedbackByEmail, setFeedbackByEmail] = useState(settings?.feedbackByEmail ?? false);
  const [feedbackEmail, setFeedbackEmail] = useState(settings?.feedbackEmail ?? "");
  const [feedbackReasons, setFeedbackReasons] = useState<ReasonDraft[]>(
    (settings?.feedbackReasons ?? []).map((r, i) => ({
      key: r.id ?? `r${i}`,
      id: r.id ?? "",
      category: r.category ?? "service",
      name: { ...r.name },
    })),
  );
  const [instagramUrl, setInstagramUrl] = useState(settings?.instagramUrl ?? "");
  const [tiktokUrl, setTiktokUrl] = useState(settings?.tiktokUrl ?? "");
  const [xUrl, setXUrl] = useState(settings?.xUrl ?? "");
  const [facebookUrl, setFacebookUrl] = useState(settings?.facebookUrl ?? "");
  const [contactPhone, setContactPhone] = useState(settings?.contactPhone ?? "");
  const [contactPhone2, setContactPhone2] = useState(settings?.contactPhone2 ?? "");
  const [contactAddress, setContactAddress] = useState(settings?.contactAddress ?? "");
  const [locationUrl, setLocationUrl] = useState(settings?.locationUrl ?? "");
  const { locked, setLocked, showLockButton } = useEditLock();
  const [tab, setTab] = useState<SettingsTab>("general");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [recropUrl, setRecropUrl] = useState<string | null>(null);
  const [viewingImage, setViewingImage] = useState<ViewTarget | null>(null);

  function openRecrop(target: "logo" | "bg") {
    const url = target === "logo" ? logoUrl : bgImageUrl;
    if (!url) return;
    setCropTarget(target);
    setRecropUrl(url);
  }

  function openCoverRecrop(index: number) {
    setCropTarget("cover");
    setCoverEditIndex(index);
    setRecropUrl(coverImages[index]);
  }

  function openWelcomeRecrop(index: number) {
    setCropTarget("welcome");
    setWelcomeEditIndex(index);
    setRecropUrl(welcomeImages[index]);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropTarget("logo");
    setCropFile(file);
    e.target.value = "";
  }

  function handleAddCoverClick() {
    setCoverEditIndex(null);
    coverInputRef.current?.click();
  }

  function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropTarget("cover");
    setCropFile(file);
    e.target.value = "";
  }

  function removeCoverImage(index: number) {
    setCoverImages((prev) => prev.filter((_, i) => i !== index));
  }

  function reorderCoverImages(sourceIndex: number, targetIndex: number) {
    if (sourceIndex === targetIndex) return;
    setCoverImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function startCoverDrag(index: number) {
    if (locked) return;
    setCoverDragIndex(index);
    setCoverOverIndex(index);
  }

  function handleAddWelcomeClick() {
    setWelcomeEditIndex(null);
    welcomeInputRef.current?.click();
  }

  function handleWelcomeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropTarget("welcome");
    setCropFile(file);
    e.target.value = "";
  }

  function removeWelcomeImage(index: number) {
    setWelcomeImages((prev) => prev.filter((_, i) => i !== index));
  }

  function reorderWelcomeImages(sourceIndex: number, targetIndex: number) {
    if (sourceIndex === targetIndex) return;
    setWelcomeImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function startWelcomeDrag(index: number) {
    if (locked) return;
    setWelcomeDragIndex(index);
    setWelcomeOverIndex(index);
  }

  useEffect(() => {
    if (coverDragIndex === null) return;

    function indexAtPoint(x: number, y: number): number | null {
      for (let i = 0; i < coverTileRefs.current.length; i++) {
        const el = coverTileRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return i;
      }
      return null;
    }

    function onMove(e: PointerEvent) {
      setCoverGhostPos({ x: e.clientX, y: e.clientY });
      const hit = indexAtPoint(e.clientX, e.clientY);
      if (hit !== null) setCoverOverIndex(hit);
    }

    function onUp(e: PointerEvent) {
      const hit = indexAtPoint(e.clientX, e.clientY);
      const target = hit ?? coverOverIndex;
      if (coverDragIndex !== null && target !== null) {
        reorderCoverImages(coverDragIndex, target);
      }
      setCoverDragIndex(null);
      setCoverOverIndex(null);
      setCoverGhostPos(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverDragIndex]);

  useEffect(() => {
    if (welcomeDragIndex === null) return;

    function indexAtPoint(x: number, y: number): number | null {
      for (let i = 0; i < welcomeTileRefs.current.length; i++) {
        const el = welcomeTileRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return i;
      }
      return null;
    }

    function onMove(e: PointerEvent) {
      setWelcomeGhostPos({ x: e.clientX, y: e.clientY });
      const hit = indexAtPoint(e.clientX, e.clientY);
      if (hit !== null) setWelcomeOverIndex(hit);
    }

    function onUp(e: PointerEvent) {
      const hit = indexAtPoint(e.clientX, e.clientY);
      const target = hit ?? welcomeOverIndex;
      if (welcomeDragIndex !== null && target !== null) {
        reorderWelcomeImages(welcomeDragIndex, target);
      }
      setWelcomeDragIndex(null);
      setWelcomeOverIndex(null);
      setWelcomeGhostPos(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [welcomeDragIndex]);

  function handleBgFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropTarget("bg");
    setCropFile(file);
    e.target.value = "";
  }

  async function handleCropped(blob: Blob) {
    const target = cropTarget;
    setCropFile(null);
    setRecropUrl(null);
    setCropTarget(null);
    setError(null);

    if (imageTooLarge(blob, appConfig?.maxImageBytes)) {
      setError(imageTooLargeText(t("error_image_too_large"), appConfig?.maxImageBytes));
      return;
    }

    if (target === "logo") setUploading(true);
    else if (target === "cover") setUploadingCover(true);
    else if (target === "welcome") setUploadingWelcome(true);
    else setUploadingBg(true);

    let url: string;
    try {
      url = await uploadService.upload(
        restaurant.slug,
        target === "logo" ? "logo" : target === "cover" ? "cover" : target === "welcome" ? "welcome" : "bg",
        blob,
      );
    } catch (err) {
      setError(t("error_upload_failed") + ": " + apiErrorText(err, t));
      setUploading(false);
      setUploadingCover(false);
      setUploadingWelcome(false);
      setUploadingBg(false);
      return;
    }

    if (target === "logo") {
      setLogoUrl(url);
      setUploading(false);
    } else if (target === "cover") {
      setCoverImages((prev) => {
        if (coverEditIndex === null) return [...prev, url];
        return prev.map((u, i) => (i === coverEditIndex ? url : u));
      });
      setCoverEditIndex(null);
      setUploadingCover(false);
    } else if (target === "welcome") {
      setWelcomeImages((prev) => {
        if (welcomeEditIndex === null) return [...prev, url];
        return prev.map((u, i) => (i === welcomeEditIndex ? url : u));
      });
      setWelcomeEditIndex(null);
      setUploadingWelcome(false);
    } else {
      setBgImageUrl(url);
      setUploadingBg(false);
    }
    // Eski görsel "Kaydet" başarılı olunca silinir.
  }

  function isValidUrl(value: string): boolean {
    try {
      const url = new URL(value);
      if (url.protocol !== "http:" && url.protocol !== "https:") return false;
      const host = url.hostname;
      if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(host)) return false;
      return !/^[0-9]+$/.test(host.split(".").pop()!);
    } catch {
      return false;
    }
  }

  async function handleSave() {
    setError(null);

    if (feedbackByEmail && !feedbackEmail.trim()) {
      setError(t("settings_feedback_email_required"));
      return;
    }

    const urlFields: [string, string][] = [
      [t("settings_google_review_link"), googleReviewUrl.trim()],
      [t("settings_instagram_link"), instagramUrl.trim()],
      [t("settings_tiktok_link"), tiktokUrl.trim()],
      [t("settings_x_link"), xUrl.trim()],
      [t("settings_facebook_link"), facebookUrl.trim()],
      [t("settings_location_link"), locationUrl.trim()],
    ];
    for (const [label, value] of urlFields) {
      if (value && !isValidUrl(value)) {
        setError(`${label} ${t("error_url_invalid_suffix")}`);
        return;
      }
    }

    setSaving(true);
    setSaved(false);

    const payload = {
      name: name.trim() || "Restoran",
      logoUrl: logoUrl || null,
      showLogoInMenu: showLogoInMenu,
      coverImageUrl: coverImages[0] || null,
      coverImages: coverImages,
      coverSlideSeconds: coverSlideSeconds,
      welcomeImages: welcomeImages,
      welcomeSlideSeconds: welcomeSlideSeconds,
      splashDurationMs: splashDurationMs,
      currency,
      defaultLanguage: defaultLanguage,
      theme,
      themeCustomColor: customColor,
      menuBgColor: bgColor,
      menuBgImageUrl: bgImageUrl || null,
      nameFont: nameFont,
      applyFontEverywhere: applyFontEverywhere,
      categoryCards: categoryCards,
      cardGlow: cardGlow,
      googleReviewUrl: googleReviewUrl.trim() || null,
      feedbackByEmail,
      feedbackEmail: feedbackEmail.trim() || null,
      feedbackReasons: feedbackReasons
        .filter((r) => (r.name.tr ?? "").trim())
        .map((r) => ({ id: r.id, category: r.category, name: r.name })),
      instagramUrl: instagramUrl.trim() || null,
      tiktokUrl: tiktokUrl.trim() || null,
      xUrl: xUrl.trim() || null,
      facebookUrl: facebookUrl.trim() || null,
      contactPhone: contactPhone.trim() || null,
      contactPhone2: contactPhone2.trim() || null,
      contactAddress: contactAddress.trim() || null,
      locationUrl: locationUrl.trim() || null,
    };

    try {
      await settingsService.update(restaurant.slug, payload);
    } catch (err) {
      setSaving(false);
      setError(t("error_save_failed") + ": " + apiErrorText(err, t));
      return;
    }

    setSaving(false);
    if (settings?.logoUrl && settings.logoUrl !== payload.logoUrl) {
      uploadService.remove(restaurant.slug, settings.logoUrl);
    }
    const originalCoverImages =
      settings?.coverImages && settings.coverImages.length > 0
        ? settings.coverImages
        : settings?.coverImageUrl
          ? [settings.coverImageUrl]
          : [];
    for (const url of originalCoverImages) {
      if (!payload.coverImages.includes(url)) {
        uploadService.remove(restaurant.slug, url);
      }
    }
    for (const url of settings?.welcomeImages ?? []) {
      if (!payload.welcomeImages.includes(url)) {
        uploadService.remove(restaurant.slug, url);
      }
    }
    if (settings?.menuBgImageUrl && settings.menuBgImageUrl !== payload.menuBgImageUrl) {
      uploadService.remove(restaurant.slug, settings.menuBgImageUrl);
    }
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 2000);
  }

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
        <div role="tabpanel" id="settings-panel-general" aria-labelledby="settings-tab-general" className={tab === "general" ? "contents" : "hidden"}>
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

        <div role="tabpanel" id="settings-panel-appearance" aria-labelledby="settings-tab-appearance" className={tab === "appearance" ? "contents" : "hidden"}>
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

        <div role="tabpanel" id="settings-panel-banners" aria-labelledby="settings-tab-banners" className={tab === "banners" ? "contents" : "hidden"}>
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

        <div role="tabpanel" id="settings-panel-contact" aria-labelledby="settings-tab-contact" className={tab === "contact" ? "contents" : "hidden"}>
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-border bg-muted p-3">
            <p className="mb-2 text-sm font-semibold">{t("settings_feedback_title")}</p>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">{t("settings_feedback_switch")}</p>
              <button
                type="button"
                onClick={() => setFeedbackByEmail((v) => !v)}
                role="switch"
                aria-checked={feedbackByEmail}
                aria-label={t("settings_feedback_switch")}
                className={`switch-track shrink-0 ${feedbackByEmail ? "switch-track-on" : ""}`}
              >
                <span className="switch-knob" />
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {feedbackByEmail ? t("settings_feedback_on_hint") : t("settings_feedback_off_hint")}
            </p>
            {feedbackByEmail && (
              <div className="mt-3">
                <label className="mb-1 block text-sm font-medium">{t("settings_feedback_email")}</label>
                <input
                  type="email"
                  value={feedbackEmail}
                  onChange={(e) => setFeedbackEmail(e.target.value)}
                  placeholder="yonetici@ornek.com"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
            )}
            {feedbackByEmail && (
              <div className="mt-3 flex flex-col gap-2">
                <p className="text-sm font-medium">{t("settings_feedback_reasons_title")}</p>
                <p className="text-xs text-muted-foreground">{t("settings_feedback_reasons_hint")}</p>
                {REASON_CATEGORIES.map((category) => (
                  <div key={category} className="flex flex-col gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t(REASON_CATEGORY_LABEL_KEYS[category])}
                    </p>
                {feedbackReasons.filter((r) => r.category === category).map((reason) => (
                  <div key={reason.key} className="rounded-lg border border-border bg-background p-2">
                    <div className="flex items-center gap-2">
                      <input
                        value={reason.name.tr ?? ""}
                        maxLength={60}
                        onChange={(e) =>
                          setFeedbackReasons((list) =>
                            list.map((r) => (r.key === reason.key ? { ...r, name: { ...r.name, tr: e.target.value } } : r)),
                          )
                        }
                        placeholder={t("settings_feedback_reason_placeholder")}
                        className="w-full min-w-0 rounded-md border border-border bg-card px-2.5 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                      />
                      <button
                        type="button"
                        onClick={() => setFeedbackReasons((list) => list.filter((r) => r.key !== reason.key))}
                        aria-label={t("settings_feedback_reason_remove")}
                        title={t("settings_feedback_reason_remove")}
                        className="shrink-0 rounded-md p-1.5 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <details className="mt-1.5">
                      <summary className="cursor-pointer text-xs text-muted-foreground">{t("settings_feedback_translations")}</summary>
                      <div className="mt-1.5 grid gap-1.5">
                        {(["en", "ru", "de"] as const).map((lang) => (
                          <input
                            key={lang}
                            value={reason.name[lang] ?? ""}
                            maxLength={60}
                            onChange={(e) =>
                              setFeedbackReasons((list) =>
                                list.map((r) => (r.key === reason.key ? { ...r, name: { ...r.name, [lang]: e.target.value } } : r)),
                              )
                            }
                            placeholder={lang.toUpperCase()}
                            className="w-full min-w-0 rounded-md border border-border bg-card px-2.5 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                          />
                        ))}
                      </div>
                    </details>
                  </div>
                ))}
                    {feedbackReasons.length < MAX_REASONS && (
                      <button
                        type="button"
                        onClick={() =>
                          setFeedbackReasons((list) => [
                            ...list,
                            { key: `new${++reasonCounter}`, id: "", category, name: { tr: "" } },
                          ])
                        }
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-sm font-medium text-muted-foreground hover:border-accent/50 hover:text-foreground"
                      >
                        <Plus size={15} /> {t("settings_feedback_reason_add")}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className={feedbackByEmail ? "opacity-50" : ""}>
            <label className="mb-1 block text-sm font-medium">{t("settings_google_review_link")}</label>
            <input
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/..."
              disabled={feedbackByEmail}
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">{t("settings_instagram_link")}</label>
            <input
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">{t("settings_tiktok_link")}</label>
            <input
              value={tiktokUrl}
              onChange={(e) => setTiktokUrl(e.target.value)}
              placeholder="https://tiktok.com/@..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">{t("settings_x_link")}</label>
            <input
              value={xUrl}
              onChange={(e) => setXUrl(e.target.value)}
              placeholder="https://x.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">{t("settings_facebook_link")}</label>
            <input
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <p className="text-xs text-muted-foreground">{t("settings_social_hint")}</p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">{t("settings_phone")}</label>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+90 5xx xxx xx xx"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">{t("settings_phone2")}</label>
              <input
                value={contactPhone2}
                onChange={(e) => setContactPhone2(e.target.value)}
                placeholder="+90 5xx xxx xx xx"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">{t("settings_address")}</label>
            <input
              value={contactAddress}
              onChange={(e) => setContactAddress(e.target.value)}
              placeholder={t("settings_address_placeholder")}
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">{t("settings_location_link")}</label>
            <input
              value={locationUrl}
              onChange={(e) => setLocationUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <p className="text-xs text-muted-foreground">{t("settings_contact_hint")}</p>
        </div>
        </div>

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
