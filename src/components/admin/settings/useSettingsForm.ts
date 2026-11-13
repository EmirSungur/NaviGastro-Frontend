import { apiErrorText } from "@/lib/api-error-text";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as settingsService from "@/services/settingsService";
import * as uploadService from "@/services/uploadService";
import type { Lang } from "@/lib/types";
import { getNameFont } from "@/lib/fonts";
import { useRestaurant } from "@/lib/restaurant-context";
import { imageTooLarge, imageTooLargeText } from "@/lib/upload-limits";
import { useAppConfig } from "@/lib/app-config";
import { useAdminLang } from "@/lib/admin-i18n";
import { useEditLock } from "@/lib/edit-lock";
import { DEFAULT_CUSTOM_COLOR, DEFAULT_BG_COLOR, CropTarget, ViewTarget, ReasonDraft, SettingsTab } from "./settingsConstants";
import type { Settings } from "@/lib/types";

/** Ayarlar formunun tüm durumu ve işleyicileri; sekmeler bunu `form` olarak alır. */
export function useSettingsForm(settings: Settings | null) {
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

  return {
    router,
    restaurant,
    appConfig,
    fileInputRef,
    coverInputRef,
    bgInputRef,
    welcomeInputRef,
    name,
    setName,
    logoUrl,
    setLogoUrl,
    showLogoInMenu,
    setShowLogoInMenu,
    uploading,
    setUploading,
    coverImages,
    setCoverImages,
    coverEditIndex,
    setCoverEditIndex,
    viewingCoverIndex,
    setViewingCoverIndex,
    uploadingCover,
    setUploadingCover,
    coverDragIndex,
    setCoverDragIndex,
    coverOverIndex,
    setCoverOverIndex,
    coverGhostPos,
    setCoverGhostPos,
    coverTileRefs,
    coverSlideSeconds,
    setCoverSlideSeconds,
    welcomeImages,
    setWelcomeImages,
    welcomeEditIndex,
    setWelcomeEditIndex,
    viewingWelcomeIndex,
    setViewingWelcomeIndex,
    uploadingWelcome,
    setUploadingWelcome,
    welcomeDragIndex,
    setWelcomeDragIndex,
    welcomeOverIndex,
    setWelcomeOverIndex,
    welcomeGhostPos,
    setWelcomeGhostPos,
    welcomeTileRefs,
    welcomeSlideSeconds,
    setWelcomeSlideSeconds,
    splashDurationMs,
    setSplashDurationMs,
    currency,
    setCurrency,
    defaultLanguage,
    setDefaultLanguage,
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
    setUploadingBg,
    nameFont,
    setNameFont,
    activeNameFont,
    applyFontEverywhere,
    setApplyFontEverywhere,
    categoryCards,
    setCategoryCards,
    cardGlow,
    setCardGlow,
    googleReviewUrl,
    setGoogleReviewUrl,
    feedbackByEmail,
    setFeedbackByEmail,
    feedbackEmail,
    setFeedbackEmail,
    feedbackReasons,
    setFeedbackReasons,
    instagramUrl,
    setInstagramUrl,
    tiktokUrl,
    setTiktokUrl,
    xUrl,
    setXUrl,
    facebookUrl,
    setFacebookUrl,
    contactPhone,
    setContactPhone,
    contactPhone2,
    setContactPhone2,
    contactAddress,
    setContactAddress,
    locationUrl,
    setLocationUrl,
    locked,
    setLocked,
    showLockButton,
    tab,
    setTab,
    saving,
    setSaving,
    saved,
    setSaved,
    error,
    setError,
    cropTarget,
    setCropTarget,
    cropFile,
    setCropFile,
    recropUrl,
    setRecropUrl,
    viewingImage,
    setViewingImage,
    openRecrop,
    openCoverRecrop,
    openWelcomeRecrop,
    handleFileChange,
    handleAddCoverClick,
    handleCoverChange,
    removeCoverImage,
    reorderCoverImages,
    startCoverDrag,
    handleAddWelcomeClick,
    handleWelcomeChange,
    removeWelcomeImage,
    reorderWelcomeImages,
    startWelcomeDrag,
    handleBgFileChange,
    handleCropped,
    isValidUrl,
    handleSave,
    settings,
  };
}

export type SettingsForm = ReturnType<typeof useSettingsForm>;
