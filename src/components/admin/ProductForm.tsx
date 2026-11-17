"use client";

import { apiErrorText } from "@/lib/api-error-text";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as productService from "@/services/productService";
import * as uploadService from "@/services/uploadService";
import type { Allergen, Category, Product, Tag } from "@/lib/types";
import { Check, ChevronDown, X, Upload, Loader2, Eye, Crop, GripVertical } from "lucide-react";
import ImageCropModal from "./ImageCropModal";
import ImageViewerModal from "@/components/shared/ImageViewerModal";
import { useRestaurant } from "@/lib/restaurant-context";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { imageTooLarge, imageTooLargeText } from "@/lib/upload-limits";
import { useAppConfig } from "@/lib/app-config";
import { discountPercent } from "@/lib/currency";
import { useAdminLang } from "@/lib/admin-i18n";

export default function ProductForm({
  product,
  categories,
  allergens,
  tags,
  allProducts,
  onClose,
  onSaved,
}: {
  product: Product | null;
  categories: Category[];
  allergens: Allergen[];
  tags: Tag[];
  allProducts: Product[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const restaurant = useRestaurant();
  const { t } = useAdminLang();
  const appConfig = useAppConfig();
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);

  const [nameTr, setNameTr] = useState(product?.name.tr ?? "");
  const [nameEn, setNameEn] = useState(product?.name.en ?? "");
  const [nameRu, setNameRu] = useState(product?.name.ru ?? "");
  const [nameDe, setNameDe] = useState(product?.name.de ?? "");
  const [descTr, setDescTr] = useState(product?.description?.tr ?? "");
  const [descEn, setDescEn] = useState(product?.description?.en ?? "");
  const [descRu, setDescRu] = useState(product?.description?.ru ?? "");
  const [descDe, setDescDe] = useState(product?.description?.de ?? "");
  const [ingrTr, setIngrTr] = useState(product?.ingredients?.tr ?? "");
  const [ingrEn, setIngrEn] = useState(product?.ingredients?.en ?? "");
  const [ingrRu, setIngrRu] = useState(product?.ingredients?.ru ?? "");
  const [ingrDe, setIngrDe] = useState(product?.ingredients?.de ?? "");
  const [price, setPrice] = useState(product?.price?.toString() ?? "");
  const [discountPrice, setDiscountPrice] = useState(product?.discountPrice?.toString() ?? "");
  const [isSoldOut, setIsSoldOut] = useState(product?.isSoldOut ?? false);
  const [timedPrice, setTimedPrice] = useState(product?.timedPrice?.toString() ?? "");
  const [timedStart, setTimedStart] = useState(product?.timedStart ?? "");
  const [timedEnd, setTimedEnd] = useState(product?.timedEnd ?? "");
  const [calories, setCalories] = useState(product?.calories?.toString() ?? "");
  const [proteinG, setProteinG] = useState(product?.proteinG?.toString() ?? "");
  const [carbsG, setCarbsG] = useState(product?.carbsG?.toString() ?? "");
  const [fatG, setFatG] = useState(product?.fatG?.toString() ?? "");
  const [categoryIds, setCategoryIds] = useState<string[]>(
    product?.categoryIds ?? (categories[0] ? [categories[0].id] : []),
  );
  const [tagIds, setTagIds] = useState<string[]>(product?.tagIds ?? []);
  const [allergenIds, setAllergenIds] = useState<string[]>(product?.allergenIds ?? []);
  // images[0] ana görsel, kalanı galeri.
  const [images, setImages] = useState<string[]>(
    [product?.imageUrl, ...(product?.galleryUrls ?? [])].filter((u): u is string => !!u),
  );
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [viewingIndex, setViewingIndex] = useState<number | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const tileRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [recropUrl, setRecropUrl] = useState<string | null>(null);

  function handleClose() {
    // Vazgeçilirse bu oturumda yüklenip kaydedilmemiş görseller silinir.
    const originalImages = [product?.imageUrl, ...(product?.galleryUrls ?? [])].filter((u): u is string => !!u);
    images.filter((url) => !originalImages.includes(url)).forEach((url) => uploadService.remove(restaurant.slug, url));
    onClose();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images]);

  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!catOpen) return;
    const close = (e: MouseEvent) => {
      if (!catRef.current?.contains(e.target as Node)) setCatOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [catOpen]);

  // categoryIds sıralıdır: ilk eleman ana kategori, kalanlar yan kategoridir.
  function toggleCategory(id: string) {
    setCategoryIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }

  function makePrimary(id: string) {
    setCategoryIds((prev) => [id, ...prev.filter((c) => c !== id)]);
  }

  function toggleTag(id: string) {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  function toggleAllergen(id: string) {
    setAllergenIds((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  }

  function handleAddImageClick() {
    setEditIndex(null);
    imageInputRef.current?.click();
  }

  function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCropFile(file);
  }

  function openRecrop(index: number) {
    setEditIndex(index);
    setRecropUrl(images[index]);
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function reorderImages(sourceIndex: number, targetIndex: number) {
    if (sourceIndex === targetIndex) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function startDrag(index: number) {
    setDragIndex(index);
    setOverIndex(index);
  }

  useEffect(() => {
    if (dragIndex === null) return;

    function indexAtPoint(x: number, y: number): number | null {
      for (let i = 0; i < tileRefs.current.length; i++) {
        const el = tileRefs.current[i];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return i;
      }
      return null;
    }

    function onMove(e: PointerEvent) {
      setGhostPos({ x: e.clientX, y: e.clientY });
      const hit = indexAtPoint(e.clientX, e.clientY);
      if (hit !== null) setOverIndex(hit);
    }

    function onUp(e: PointerEvent) {
      const hit = indexAtPoint(e.clientX, e.clientY);
      const target = hit ?? overIndex;
      if (dragIndex !== null && target !== null) {
        reorderImages(dragIndex, target);
      }
      setDragIndex(null);
      setOverIndex(null);
      setGhostPos(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragIndex]);

  async function handleCropped(blob: Blob) {
    setCropFile(null);
    setRecropUrl(null);

    if (imageTooLarge(blob, appConfig?.maxImageBytes)) {
      setError(imageTooLargeText(t("error_image_too_large"), appConfig?.maxImageBytes));
      return;
    }

    setUploadingImage(true);
    setError(null);
    try {
      const url = await uploadService.upload(restaurant.slug, "products", blob);
      setImages((prev) => {
        if (editIndex === null) return [...prev, url];
        return prev.map((u, i) => (i === editIndex ? url : u));
      });
    } catch (err) {
      setError(t("error_upload_failed") + ": " + apiErrorText(err, t));
    }
    setEditIndex(null);
    setUploadingImage(false);
    // Eski görsel handleSave başarılı olunca silinir.
  }

  async function handleSave() {
    if (!nameTr.trim() || !price) {
      setError(t("error_name_price_required"));
      return;
    }
    if (discountPrice.trim() && parseFloat(discountPrice) >= parseFloat(price)) {
      setError(t("error_discount_too_high"));
      return;
    }
    const timedFilled = [timedPrice.trim(), timedStart, timedEnd].filter(Boolean).length;
    if (timedFilled > 0 && timedFilled < 3) {
      setError(t("error_timed_incomplete"));
      return;
    }
    if (timedFilled === 3 && parseFloat(timedPrice) >= parseFloat(price)) {
      setError(t("error_timed_price_too_high"));
      return;
    }
    setSaving(true);
    setError(null);

    const descriptionObj =
      descTr.trim() || descEn.trim() || descRu.trim() || descDe.trim()
        ? {
            tr: descTr.trim(),
            en: descEn.trim() || null,
            ru: descRu.trim() || null,
            de: descDe.trim() || null,
          }
        : null;
    const ingredientsObj =
      ingrTr.trim() || ingrEn.trim() || ingrRu.trim() || ingrDe.trim()
        ? {
            tr: ingrTr.trim(),
            en: ingrEn.trim() || null,
            ru: ingrRu.trim() || null,
            de: ingrDe.trim() || null,
          }
        : null;

    const payload = {
      name: {
        tr: nameTr.trim(),
        en: nameEn.trim() || null,
        ru: nameRu.trim() || null,
        de: nameDe.trim() || null,
      },
      description: descriptionObj,
      ingredients: ingredientsObj,
      price: parseFloat(price),
      discountPrice: discountPrice.trim() ? parseFloat(discountPrice) : null,
      isSoldOut,
      timedPrice: timedFilled === 3 ? parseFloat(timedPrice) : null,
      timedStart: timedFilled === 3 ? timedStart : null,
      timedEnd: timedFilled === 3 ? timedEnd : null,
      categoryIds,
      primaryCategoryId: categoryIds[0] ?? null,
      tagIds: tagIds,
      allergenIds: allergenIds,
      imageUrl: images[0] ?? null,
      galleryUrls: images.slice(1),
      calories: calories.trim() ? parseInt(calories, 10) : null,
      proteinG: proteinG.trim() ? parseFloat(proteinG) : null,
      carbsG: carbsG.trim() ? parseFloat(carbsG) : null,
      fatG: fatG.trim() ? parseFloat(fatG) : null,
    };

    try {
      if (product) {
        await productService.update(restaurant.slug, product.id, payload);
      } else {
        const sameCategory = allProducts.filter((p) =>
          payload.categoryIds.length === 0
            ? p.categoryIds.length === 0
            : p.categoryIds.some((c) => payload.categoryIds.includes(c)),
        );
        const nextSort = sameCategory.reduce((m, p) => Math.max(m, p.sortOrder), -1) + 1;
        await productService.create(restaurant.slug, { ...payload, sortOrder: nextSort });
      }
    } catch (err) {
      setSaving(false);
      setError(t("error_save_failed") + ": " + apiErrorText(err, t));
      return;
    }

    setSaving(false);
    const originalImages = [product?.imageUrl, ...(product?.galleryUrls ?? [])].filter((u): u is string => !!u);
    originalImages.filter((url) => !images.includes(url)).forEach((url) => uploadService.remove(restaurant.slug, url));
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={product ? t("product_edit_title") : t("product_new_title")}
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-2xl bg-card outline-none sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="text-lg font-bold">{product ? t("product_edit_title") : t("product_new_title")}</h2>
          <button onClick={handleClose} aria-label={t("common_cancel")} className="text-muted-foreground">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-4">
            <div>
              <p className="mb-1 text-sm font-medium">{t("common_image")}</p>
              <p className="mb-2 text-xs text-muted-foreground">{t("product_image_hint")}</p>
              <div className={`mb-2 grid grid-cols-3 gap-2 sm:grid-cols-4 ${dragIndex !== null ? "select-none" : ""}`}>
                {images.map((url, i) => (
                  <div
                    key={url + i}
                    ref={(el) => {
                      tileRefs.current[i] = el;
                    }}
                    className={`group relative aspect-square overflow-hidden rounded-xl border transition-opacity ${
                      dragIndex === i
                        ? "opacity-40"
                        : dragIndex !== null && overIndex === i
                          ? "border-accent shadow-[var(--shadow-glow)]"
                          : "border-border"
                    }`}
                    style={{ touchAction: dragIndex !== null ? "none" : undefined }}
                  >
                    <Image src={url} alt="" fill sizes="120px" className="object-cover" />
                    <span className="absolute left-1.5 top-1.5 z-10 flex size-5 items-center justify-center rounded-full bg-black/60 text-[11px] font-semibold text-white">
                      {i + 1}
                    </span>
                    <span
                      onPointerDown={() => startDrag(i)}
                      aria-label={t("settings_drag_to_reorder")}
                      className="absolute right-1.5 top-1.5 z-10 flex size-5 cursor-grab touch-none items-center justify-center rounded-full bg-black/60 text-white active:cursor-grabbing"
                    >
                      <GripVertical size={13} />
                    </span>
                    <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                      <button
                        onClick={() => setViewingIndex(i)}
                        aria-label={t("common_view")}
                        className="rounded-lg bg-white/90 p-1.5 text-black"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        onClick={() => openRecrop(i)}
                        aria-label={t("common_edit")}
                        className="rounded-lg bg-white/90 p-1.5 text-black"
                      >
                        <Crop size={14} />
                      </button>
                      <button
                        onClick={() => removeImage(i)}
                        aria-label={t("settings_remove")}
                        className="rounded-lg bg-white/90 p-1.5 text-red-600"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={handleAddImageClick}
                  disabled={uploadingImage}
                  className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-muted-foreground hover:border-accent/40 disabled:opacity-50"
                >
                  {uploadingImage ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                  <span className="text-xs font-medium">{uploadingImage ? t("common_uploading") : t("common_add_photo")}</span>
                </button>
              </div>
              <input ref={imageInputRef} type="file" accept="image/*" hidden onChange={handleImageFileChange} />
              {dragIndex !== null && ghostPos && images[dragIndex] && (
                <div
                  className="pointer-events-none fixed z-50 h-16 w-16 overflow-hidden rounded-xl border border-accent/50 opacity-90 shadow-[var(--shadow-glow)]"
                  style={{ left: ghostPos.x + 16, top: ghostPos.y - 24 }}
                >
                  <Image src={images[dragIndex]} alt="" fill sizes="64px" className="object-cover" />
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_name_tr")}</label>
                <input
                  value={nameTr}
                  onChange={(e) => setNameTr(e.target.value)}
                  placeholder="ör. Mercimek Çorbası"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_name_en")}</label>
                <input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Lentil Soup"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_name_ru")}</label>
                <input
                  value={nameRu}
                  onChange={(e) => setNameRu(e.target.value)}
                  placeholder="напр. Чечевичный суп"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_name_de")}</label>
                <input
                  value={nameDe}
                  onChange={(e) => setNameDe(e.target.value)}
                  placeholder="z.B. Linsensuppe"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs text-muted-foreground">{t("product_desc_hint")}</p>
              <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_desc_tr")}</label>
                <textarea
                  value={descTr}
                  onChange={(e) => setDescTr(e.target.value)}
                  placeholder="Kısa tanıtım cümlesi (ör. sunum şekli, lezzet)"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_desc_en")}</label>
                <textarea
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  placeholder="Short description (presentation, flavor, etc.)"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_desc_ru")}</label>
                <textarea
                  value={descRu}
                  onChange={(e) => setDescRu(e.target.value)}
                  placeholder="Краткое описание блюда"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_desc_de")}</label>
                <textarea
                  value={descDe}
                  onChange={(e) => setDescDe(e.target.value)}
                  placeholder="Kurze Beschreibung des Gerichts"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs text-muted-foreground">{t("product_ingredients_hint")}</p>
              <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_ingredients_tr")}</label>
                <textarea
                  value={ingrTr}
                  onChange={(e) => setIngrTr(e.target.value)}
                  placeholder="ör. Kırmızı mercimek, soğan, tereyağı, nane"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_ingredients_en")}</label>
                <textarea
                  value={ingrEn}
                  onChange={(e) => setIngrEn(e.target.value)}
                  placeholder="e.g. Red lentils, onion, butter, mint"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_ingredients_ru")}</label>
                <textarea
                  value={ingrRu}
                  onChange={(e) => setIngrRu(e.target.value)}
                  placeholder="напр. Красная чечевица, лук, масло, мята"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_ingredients_de")}</label>
                <textarea
                  value={ingrDe}
                  onChange={(e) => setIngrDe(e.target.value)}
                  placeholder="z.B. Rote Linsen, Zwiebel, Butter, Minze"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("product_price")}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-muted-foreground">{t("product_discount_price")}</label>
                    {discountPrice.trim() &&
                      price.trim() &&
                      parseFloat(discountPrice) > 0 &&
                      parseFloat(discountPrice) < parseFloat(price) && (
                        <span className="rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-500">
                          -%{discountPercent(parseFloat(price), parseFloat(discountPrice))}
                        </span>
                      )}
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    placeholder={t("product_discount_optional")}
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                  <p className="text-xs text-muted-foreground">{t("product_discount_hint")}</p>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">{t("product_category")}</label>
                <div ref={catRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={catOpen}
                    onClick={() => setCatOpen((o) => !o)}
                    className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-left text-sm outline-none ring-accent/30 focus:ring-2"
                  >
                    <span className="flex min-w-0 flex-wrap gap-1">
                      {categoryIds.length > 0 ? (
                        categoryIds.map((id, index) => {
                          const c = categories.find((x) => x.id === id);
                          if (!c) return null;
                          return (
                            <span
                              key={id}
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                index === 0 ? "bg-accent text-accent-foreground" : "border border-accent/50 text-foreground"
                              }`}
                            >
                              {index === 0 ? `★ ${c.name.tr}` : c.name.tr}
                            </span>
                          );
                        })
                      ) : (
                        <span className="text-muted-foreground">{t("common_uncategorized")}</span>
                      )}
                    </span>
                    <ChevronDown size={16} className="shrink-0 text-muted-foreground" />
                  </button>
                  {catOpen && (
                    <ul
                      role="listbox"
                      aria-multiselectable="true"
                      className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-border bg-background p-1 shadow-lg"
                    >
                      {categories.map((c) => {
                        const active = categoryIds.includes(c.id);
                        return (
                          <li
                            key={c.id}
                            role="option"
                            aria-selected={active}
                            className={`flex items-center gap-1 rounded-md ${active ? "bg-accent/15" : ""}`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleCategory(c.id)}
                              className={`flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted ${active ? "font-semibold" : ""}`}
                            >
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-border">
                                {active && <Check size={14} className="text-accent" />}
                              </span>
                              <span className="truncate">{c.name.tr}</span>
                            </button>
                            {active && categoryIds[0] === c.id && (
                              <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                                {t("product_category_primary")}
                              </span>
                            )}
                            {active && categoryIds[0] !== c.id && (
                              <button
                                type="button"
                                onClick={() => makePrimary(c.id)}
                                className="mr-1 shrink-0 rounded-full border border-accent/50 px-2 py-0.5 text-[11px] font-medium text-accent hover:bg-accent/10"
                              >
                                {t("product_category_make_primary")}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                {categoryIds.length > 1 && (
                  <p className="text-xs text-muted-foreground">{t("product_category_primary_hint")}</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border p-3">
              <p className="text-sm font-medium">{t("product_timed_title")}</p>
              <p className="mb-2 text-xs text-muted-foreground">{t("product_timed_hint")}</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1">
                  <label htmlFor="timed-price" className="text-xs font-medium text-muted-foreground">{t("product_timed_price")}</label>
                  <input id="timed-price" type="number" step="0.01" min="0" value={timedPrice} onChange={(e) => setTimedPrice(e.target.value)} className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2" />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="timed-start" className="text-xs font-medium text-muted-foreground">{t("product_timed_start")}</label>
                  <input id="timed-start" type="time" value={timedStart} onChange={(e) => setTimedStart(e.target.value)} className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2" />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="timed-end" className="text-xs font-medium text-muted-foreground">{t("product_timed_end")}</label>
                  <input id="timed-end" type="time" value={timedEnd} onChange={(e) => setTimedEnd(e.target.value)} className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2" />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm">
              <button
                type="button"
                onClick={() => setIsSoldOut((v) => !v)}
                role="switch"
                aria-checked={isSoldOut}
                className={`switch-track shrink-0 ${isSoldOut ? "switch-track-on" : ""}`}
              >
                <span className="switch-knob" />
              </button>
              <span>
                {t("product_sold_out_label")}
                <span className="block text-xs font-normal text-muted-foreground">{t("product_sold_out_hint")}</span>
              </span>
            </label>

            <div>
              <p className="mb-1 text-sm font-medium">{t("product_nutrition_title")}</p>
              <p className="mb-2 text-xs text-muted-foreground">{t("product_nutrition_hint")}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("product_calories")}</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="320"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("product_protein")}</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={proteinG}
                    onChange={(e) => setProteinG(e.target.value)}
                    placeholder="12"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("product_carbs")}</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={carbsG}
                    onChange={(e) => setCarbsG(e.target.value)}
                    placeholder="40"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">{t("product_fat")}</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fatG}
                    onChange={(e) => setFatG(e.target.value)}
                    placeholder="10"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">{t("product_tags_title")}</p>
              <p className="mb-2 text-xs text-muted-foreground">{t("product_tags_hint")}</p>
              {tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => {
                    const active = tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        onClick={() => toggleTag(tag.id)}
                        className="chip"
                        style={
                          active
                            ? { borderColor: "transparent", background: tag.color, color: "#ffffff" }
                            : { borderColor: tag.color, color: tag.color }
                        }
                      >
                        <span>{tag.emoji}</span>
                        {tag.name.tr}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{t("product_tags_empty")}</p>
              )}
            </div>

            {allergens.length > 0 && (
              <div>
                <p className="mb-1 text-sm font-medium">{t("product_allergens_title")}</p>
                <p className="mb-2 text-xs text-muted-foreground">{t("product_allergens_hint")}</p>
                <div className="flex flex-wrap gap-2">
                  {allergens.map((a) => {
                    const active = allergenIds.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        onClick={() => toggleAllergen(a.id)}
                        className="chip"
                        style={
                          active
                            ? { borderColor: "transparent", background: a.color, color: "#ffffff" }
                            : { borderColor: a.color, color: a.color }
                        }
                      >
                        <span className="size-2 rounded-full" style={{ background: active ? "#ffffff" : a.color }} />
                        {a.name.tr}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        </div>

        <div className="flex gap-2 border-t border-border p-4">
          <button
            onClick={handleSave}
            disabled={saving || uploadingImage}
            className="flex-1 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
          >
            {saving ? t("common_saving") : t("common_save")}
          </button>
          <button onClick={handleClose} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium">
            {t("common_cancel")}
          </button>
        </div>
      </div>

      {(cropFile || recropUrl) && (
        <ImageCropModal
          source={cropFile ?? recropUrl!}
          // Liste 1:1, detay ~1.43: ikisinin ortası kullanılıyor.
          aspect={5 / 4}
          onCancel={() => {
            setCropFile(null);
            setRecropUrl(null);
            setEditIndex(null);
          }}
          onCropped={handleCropped}
        />
      )}

      {viewingIndex !== null && images[viewingIndex] && (
        <ImageViewerModal src={images[viewingIndex]} onClose={() => setViewingIndex(null)} closeLabel={t("common_close")} />
      )}
    </div>
  );
}
