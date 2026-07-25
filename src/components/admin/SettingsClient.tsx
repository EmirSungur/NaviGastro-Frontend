"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import type { Lang, Settings } from "@/lib/types";
import { Upload, Loader2, Check, UtensilsCrossed, Eye, Crop, X, GripVertical, Lock, LockOpen } from "lucide-react";
import ImageCropModal from "./ImageCropModal";
import ImageViewerModal from "@/components/shared/ImageViewerModal";
import { THEMES, CUSTOM_THEME_ID } from "@/lib/themes";
import { NAME_FONTS, getNameFont } from "@/lib/fonts";
import { BG_PRESETS } from "@/lib/bg-presets";
import { useRestaurant } from "@/lib/restaurant-context";
import { deleteMenuImage } from "@/lib/supabase/storage";
import { imageTooLarge } from "@/lib/upload-limits";
import ColorWheelPicker from "./ColorWheelPicker";

const DEFAULT_CUSTOM_COLOR = "#10b981";
const DEFAULT_BG_COLOR = "#0a0e0f";

type CropTarget = "logo" | "cover" | "bg";
type ViewTarget = "logo" | "bg";

const CURRENCIES = ["TRY", "USD", "EUR", "GBP"];

export default function SettingsClient({ settings }: { settings: Settings | null }) {
  const supabase = createClient();
  const router = useRouter();
  const restaurant = useRestaurant();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(settings?.name ?? "");
  const [logoUrl, setLogoUrl] = useState(settings?.logo_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [coverImages, setCoverImages] = useState<string[]>(
    settings?.cover_images && settings.cover_images.length > 0
      ? settings.cover_images
      : settings?.cover_image_url
        ? [settings.cover_image_url]
        : [],
  );
  const [coverEditIndex, setCoverEditIndex] = useState<number | null>(null);
  const [viewingCoverIndex, setViewingCoverIndex] = useState<number | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverDragIndex, setCoverDragIndex] = useState<number | null>(null);
  const [coverOverIndex, setCoverOverIndex] = useState<number | null>(null);
  const [coverGhostPos, setCoverGhostPos] = useState<{ x: number; y: number } | null>(null);
  const coverTileRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [coverSlideSeconds, setCoverSlideSeconds] = useState(settings?.cover_slide_seconds ?? 5);
  const [splashDurationMs, setSplashDurationMs] = useState(settings?.splash_duration_ms ?? 800);
  const [currency, setCurrency] = useState(settings?.currency ?? "TRY");
  const [defaultLanguage, setDefaultLanguage] = useState<Lang>(settings?.default_language ?? "tr");
  const [theme, setTheme] = useState(settings?.theme ?? "emerald");
  const [customColor, setCustomColor] = useState(settings?.theme_custom_color ?? DEFAULT_CUSTOM_COLOR);
  const [pickingCustomColor, setPickingCustomColor] = useState(false);
  const [bgColor, setBgColor] = useState(settings?.menu_bg_color ?? DEFAULT_BG_COLOR);
  const [pickingBgColor, setPickingBgColor] = useState(false);
  const [bgImageUrl, setBgImageUrl] = useState(settings?.menu_bg_image_url ?? "");
  const [uploadingBg, setUploadingBg] = useState(false);
  const [nameFont, setNameFont] = useState(settings?.name_font ?? "default");
  const activeNameFont = getNameFont(nameFont);
  const [categoryCards, setCategoryCards] = useState(settings?.category_cards ?? false);
  const [googleReviewUrl, setGoogleReviewUrl] = useState(settings?.google_review_url ?? "");
  const [instagramUrl, setInstagramUrl] = useState(settings?.instagram_url ?? "");
  const [tiktokUrl, setTiktokUrl] = useState(settings?.tiktok_url ?? "");
  const [xUrl, setXUrl] = useState(settings?.x_url ?? "");
  const [facebookUrl, setFacebookUrl] = useState(settings?.facebook_url ?? "");
  const [contactPhone, setContactPhone] = useState(settings?.contact_phone ?? "");
  const [contactPhone2, setContactPhone2] = useState(settings?.contact_phone_2 ?? "");
  const [contactAddress, setContactAddress] = useState(settings?.contact_address ?? "");
  const [locationUrl, setLocationUrl] = useState(settings?.location_url ?? "");
  const [locked, setLocked] = useState(true);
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

    if (imageTooLarge(blob)) {
      setError("Görsel 5 MB sınırını aşıyor. Lütfen daha küçük bir görsel seçin.");
      return;
    }

    if (target === "logo") setUploading(true);
    else if (target === "cover") setUploadingCover(true);
    else setUploadingBg(true);

    const path = `restaurants/${restaurant.id}/${target}/${crypto.randomUUID()}.jpg`;
    const { error: uploadError } = await supabase.storage.from("menu-images").upload(path, blob, {
      upsert: true,
      contentType: "image/jpeg",
    });

    if (uploadError) {
      setError("Görsel yüklenemedi: " + uploadError.message);
      setUploading(false);
      setUploadingCover(false);
      setUploadingBg(false);
      return;
    }

    const { data } = supabase.storage.from("menu-images").getPublicUrl(path);
    if (target === "logo") {
      setLogoUrl(data.publicUrl);
      setUploading(false);
    } else if (target === "cover") {
      setCoverImages((prev) => {
        if (coverEditIndex === null) return [...prev, data.publicUrl];
        return prev.map((u, i) => (i === coverEditIndex ? data.publicUrl : u));
      });
      setCoverEditIndex(null);
      setUploadingCover(false);
    } else {
      setBgImageUrl(data.publicUrl);
      setUploadingBg(false);
    }
    // Eski görsel burada silinmiyor — "Kaydet" başarılı olduktan sonra silinir.
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);

    const payload = {
      name: name.trim() || "Restoran",
      logo_url: logoUrl || null,
      cover_image_url: coverImages[0] || null,
      cover_images: coverImages,
      cover_slide_seconds: coverSlideSeconds,
      splash_duration_ms: splashDurationMs,
      currency,
      default_language: defaultLanguage,
      theme,
      theme_custom_color: customColor,
      menu_bg_color: bgColor,
      menu_bg_image_url: bgImageUrl || null,
      name_font: nameFont,
      category_cards: categoryCards,
      google_review_url: googleReviewUrl.trim() || null,
      instagram_url: instagramUrl.trim() || null,
      tiktok_url: tiktokUrl.trim() || null,
      x_url: xUrl.trim() || null,
      facebook_url: facebookUrl.trim() || null,
      contact_phone: contactPhone.trim() || null,
      contact_phone_2: contactPhone2.trim() || null,
      contact_address: contactAddress.trim() || null,
      location_url: locationUrl.trim() || null,
    };

    const { error: saveError } = settings
      ? await supabase.from("settings").update(payload).eq("restaurant_id", restaurant.id)
      : await supabase.from("settings").insert({ ...payload, restaurant_id: restaurant.id });

    setSaving(false);
    if (saveError) {
      setError("Kaydedilemedi: " + saveError.message);
      return;
    }
    if (settings?.logo_url && settings.logo_url !== payload.logo_url) {
      deleteMenuImage(supabase, settings.logo_url);
    }
    const originalCoverImages =
      settings?.cover_images && settings.cover_images.length > 0
        ? settings.cover_images
        : settings?.cover_image_url
          ? [settings.cover_image_url]
          : [];
    for (const url of originalCoverImages) {
      if (!payload.cover_images.includes(url)) {
        deleteMenuImage(supabase, url);
      }
    }
    if (settings?.menu_bg_image_url && settings.menu_bg_image_url !== payload.menu_bg_image_url) {
      deleteMenuImage(supabase, settings.menu_bg_image_url);
    }
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ayarlar</h1>
          <p className="text-sm text-muted-foreground">Restoran bilgilerinizi düzenleyin</p>
        </div>
        <button
          onClick={() => setLocked((v) => !v)}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
            locked ? "border-border" : "border-accent/50 text-accent"
          }`}
          title={locked ? "Düzenlemek için kilidi açın" : "Kilitle"}
        >
          {locked ? <Lock size={15} /> : <LockOpen size={15} />}
          {locked ? "Kilitli" : "Kilit Açık"}
        </button>
      </div>

      <fieldset disabled={locked} className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6">
        <div>
          <p className="mb-2 text-sm font-medium">Logo</p>
          <p className="mb-2 text-xs text-muted-foreground">
            Sayfa açılırken kısa süreliğine gösterilen yükleniyor ekranında kullanılır.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt=""
                width={64}
                height={64}
                draggable={false}
                className="size-16 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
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
                {uploading ? "Yükleniyor..." : "Logo Yükle"}
              </button>
              {logoUrl && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setViewingImage("logo")}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                  >
                    <Eye size={15} /> Görüntüle
                  </button>
                  <button
                    onClick={() => openRecrop("logo")}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                  >
                    <Crop size={15} /> Düzenle
                  </button>
                </div>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Yükleniyor Ekranı Süresi</label>
            <span className="text-sm text-muted-foreground">{(splashDurationMs / 1000).toFixed(1)} sn</span>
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
          <p className="text-xs text-muted-foreground">
            Sayfa açılırken logonun ne kadar süre ekranda kalacağını belirler.
          </p>
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">Kapak Görselleri (Kayan Banner)</p>
          <p className="mb-2 text-xs text-muted-foreground">
            Birden fazla görsel ekleyin; müşteri menüsünde sırayla kayan bir banner olarak gösterilir. İlk sıradaki
            görsel önce gösterilir. Sıralamayı değiştirmek için tutamaçtan sürükleyin.
          </p>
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
                  aria-label="Sürükleyerek sırala"
                  className="absolute right-1.5 top-1.5 z-10 flex size-5 cursor-grab touch-none items-center justify-center rounded-full bg-black/60 text-white active:cursor-grabbing"
                >
                  <GripVertical size={13} />
                </span>
                <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                  <button
                    onClick={() => setViewingCoverIndex(i)}
                    aria-label="Görüntüle"
                    className="rounded-lg bg-white/90 p-1.5 text-black"
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    onClick={() => openCoverRecrop(i)}
                    aria-label="Düzenle"
                    className="rounded-lg bg-white/90 p-1.5 text-black"
                  >
                    <Crop size={14} />
                  </button>
                  <button
                    onClick={() => removeCoverImage(i)}
                    aria-label="Kaldır"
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
              <span className="text-xs font-medium">{uploadingCover ? "Yükleniyor..." : "Görsel Ekle"}</span>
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
              <label className="text-sm font-medium">Banner Kayma Hızı</label>
              <span className="text-sm text-muted-foreground">{coverSlideSeconds} sn</span>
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
            <p className="text-xs text-muted-foreground">
              Her görselin banner&apos;da ne kadar süre gösterileceğini belirler.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">Restoran Adı</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">Restoran Adı Yazı Tipi</label>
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
            <span
              className="accent-gradient-text shrink-0 truncate text-lg"
              style={{
                fontFamily: activeNameFont.family,
                fontWeight: activeNameFont.weight ?? "700",
                fontStyle: activeNameFont.style ?? "normal",
              }}
            >
              {name || "Restoran"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          <label className="text-sm font-medium">Para Birimi</label>
          <label className="text-sm font-medium">Varsayılan Dil</label>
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

        <div className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Google Değerlendirme Linki</label>
            <input
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Instagram Linki</label>
            <input
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">TikTok Linki</label>
            <input
              value={tiktokUrl}
              onChange={(e) => setTiktokUrl(e.target.value)}
              placeholder="https://tiktok.com/@..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">X (Twitter) Linki</label>
            <input
              value={xUrl}
              onChange={(e) => setXUrl(e.target.value)}
              placeholder="https://x.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Facebook Linki</label>
            <input
              value={facebookUrl}
              onChange={(e) => setFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Girilirse müşteri menüsünün en altında birer buton olarak gösterilir.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Telefon</label>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+90 5xx xxx xx xx"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">2. Telefon</label>
              <input
                value={contactPhone2}
                onChange={(e) => setContactPhone2(e.target.value)}
                placeholder="+90 5xx xxx xx xx"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Adres</label>
            <input
              value={contactAddress}
              onChange={(e) => setContactAddress(e.target.value)}
              placeholder="Mah. Sok. No: İlçe/Şehir"
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Konum (Harita) Linki</label>
            <input
              value={locationUrl}
              onChange={(e) => setLocationUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Girilirse müşteri menüsünün en altında iletişim bilgisi olarak gösterilir.
          </p>
        </div>

        <div>
          <p className="mb-1 text-sm font-medium">Menü Teması</p>
          <p className="mb-3 text-xs text-muted-foreground">
            Müşteri menüsünün renk temasını seçin ve altındaki Kaydet butonuna basın.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                title={t.description}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
                  theme === t.id ? "border-accent bg-muted" : "border-border hover:border-accent/40"
                }`}
              >
                <span
                  className="h-8 w-full rounded-lg"
                  style={{ background: `linear-gradient(120deg, ${t.accent}, ${t.accent2})` }}
                />
                <span className="flex items-center gap-1 text-xs font-medium">
                  {t.tech && <span>⚡</span>}
                  {t.label}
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
                title="Kendi renginizi seçin"
                className={`flex w-full flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
                  theme === CUSTOM_THEME_ID ? "border-accent bg-muted" : "border-border hover:border-accent/40"
                }`}
              >
                <span
                  className="h-8 w-full rounded-lg border border-border"
                  style={{ background: customColor }}
                />
                <span className="text-xs font-medium">Özel</span>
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
          <p className="mb-1 text-sm font-medium">Menü Arka Planı</p>
          <p className="mb-3 text-xs text-muted-foreground">
            Arka plan rengini seçin; isterseniz üzerine bir arka plan görseli de ekleyebilirsiniz.
          </p>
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
                title="Kendi renginizi seçin"
                className={`flex w-full flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
                  !BG_PRESETS.some((p) => p.color === bgColor) ? "border-accent bg-muted" : "border-border hover:border-accent/40"
                }`}
              >
                <span className="h-8 w-full rounded-lg border border-border" style={{ background: bgColor }} />
                <span className="text-xs font-medium">Özel</span>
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
                {uploadingBg ? "Yükleniyor..." : bgImageUrl ? "Görseli Değiştir" : "Arka Plan Görseli Yükle"}
              </button>
              {bgImageUrl && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setViewingImage("bg")}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                  >
                    <Eye size={15} /> Görüntüle
                  </button>
                  <button
                    onClick={() => openRecrop("bg")}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                  >
                    <Crop size={15} /> Düzenle
                  </button>
                  <button
                    onClick={() => setBgImageUrl("")}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-red-600"
                  >
                    <X size={15} /> Kaldır
                  </button>
                </div>
              )}
            </div>
            <input ref={bgInputRef} type="file" accept="image/*" hidden onChange={handleBgFileChange} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
          <div>
            <p className="text-sm font-medium">Kategorileri kart olarak göster</p>
            <p className="text-xs text-muted-foreground">
              Açıkken müşteri önce kategori kartlarını görür, birine dokununca o kategorinin ürünlerine geçer.
              Kapalıyken tüm ürünler tek sayfada kategori başlıklarıyla listelenir.
            </p>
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

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          onClick={handleSave}
          disabled={saving || uploading}
          className="flex items-center justify-center gap-2 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {saved ? <Check size={16} /> : null}
          {saving ? "Kaydediliyor..." : saved ? "Kaydedildi" : "Kaydet"}
        </button>
      </fieldset>

      {(cropFile || recropUrl) && cropTarget && (
        <ImageCropModal
          source={cropFile ?? recropUrl!}
          aspect={cropTarget === "logo" ? 1 : cropTarget === "cover" ? 2.5 : 9 / 16}
          onCancel={() => {
            setCropFile(null);
            setRecropUrl(null);
            setCropTarget(null);
            setCoverEditIndex(null);
          }}
          onCropped={handleCropped}
        />
      )}

      {viewingImage && (
        <ImageViewerModal
          src={viewingImage === "logo" ? logoUrl : bgImageUrl}
          onClose={() => setViewingImage(null)}
        />
      )}

      {viewingCoverIndex !== null && (
        <ImageViewerModal src={coverImages[viewingCoverIndex]} onClose={() => setViewingCoverIndex(null)} />
      )}
    </div>
  );
}
