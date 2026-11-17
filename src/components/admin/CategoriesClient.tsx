"use client";

import { apiErrorText } from "@/lib/api-error-text";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as categoryService from "@/services/categoryService";
import * as uploadService from "@/services/uploadService";
import type { Category } from "@/lib/types";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  Check,
  Upload,
  Crop,
  UtensilsCrossed,
  GripVertical,
  Lock,
  LockOpen,
} from "lucide-react";
import ImageCropModal from "./ImageCropModal";
import ImageViewerModal from "@/components/shared/ImageViewerModal";
import { useRestaurant } from "@/lib/restaurant-context";
import { imageTooLarge, imageTooLargeText } from "@/lib/upload-limits";
import { useAppConfig } from "@/lib/app-config";
import { useAdminLang } from "@/lib/admin-i18n";
import { localizedName } from "@/lib/types";
import { useEditLock } from "@/lib/edit-lock";
import { useDragAutoScroll } from "@/lib/useDragAutoScroll";

/** Kategori görseli kırpma oranları: normal kart ~5:4, duble kart menüde iki kat genişlikte (~2.5:1). */
const NORMAL_CROP_ASPECT = 5 / 4;
const WIDE_CROP_ASPECT = 5 / 2;

export default function CategoriesClient({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const restaurant = useRestaurant();
  const { t, lang } = useAdminLang();
  const appConfig = useAppConfig();
  const [categories, setCategories] = useState(initialCategories);
  const { locked, setLocked, showLockButton } = useEditLock();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [dropPosition, setDropPosition] = useState<"before" | "after" | null>(null);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const [reordering, setReordering] = useState(false);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [adding, setAdding] = useState(false);
  const [newTr, setNewTr] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newRu, setNewRu] = useState("");
  const [newDe, setNewDe] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newWide, setNewWide] = useState(false);
  const [newAuto, setNewAuto] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTr, setEditTr] = useState("");
  const [editEn, setEditEn] = useState("");
  const [editRu, setEditRu] = useState("");
  const [editDe, setEditDe] = useState("");
  const [editImageUrl, setEditImageUrl] = useState("");
  const [editWide, setEditWide] = useState(false);
  const [editAuto, setEditAuto] = useState(false);
  const [editOriginalImageUrl, setEditOriginalImageUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [recropUrl, setRecropUrl] = useState<string | null>(null);
  const [cropContext, setCropContext] = useState<"new" | string | null>(null);
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function refresh() {
    const data = await categoryService.list(restaurant.slug);
    setCategories(data);
  }

  function triggerUpload(context: "new" | string) {
    setCropContext(context);
    fileInputRef.current?.click();
  }

  function triggerRecrop(context: "new" | string, url: string) {
    setCropContext(context);
    setRecropUrl(url);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropFile(file);
    e.target.value = "";
  }

  async function handleCropped(blob: Blob) {
    const context = cropContext;
    setCropFile(null);
    setRecropUrl(null);
    setCropContext(null);

    if (imageTooLarge(blob, appConfig?.maxImageBytes)) {
      setError(imageTooLargeText(t("error_image_too_large"), appConfig?.maxImageBytes));
      return;
    }

    setBusy(true);

    let url: string;
    try {
      url = await uploadService.upload(restaurant.slug, "categories", blob);
    } catch (err) {
      setBusy(false);
      setError(t("error_upload_failed") + ": " + apiErrorText(err, t));
      return;
    }
    setBusy(false);

    if (context === "new") {
      setNewImageUrl(url);
    } else if (context) {
      setEditImageUrl(url);
    }
    // Eski görsel kayıt başarılı olunca silinir.
  }

  async function handleAdd() {
    if (!newTr.trim()) return;
    setBusy(true);
    setError(null);
    const maxSort = categories.reduce((m, c) => Math.max(m, c.sortOrder), -1);
    try {
      await categoryService.create(restaurant.slug, {
        name: {
          tr: newTr.trim(),
          en: newEn.trim() || null,
          ru: newRu.trim() || null,
          de: newDe.trim() || null,
        },
        imageUrl: newImageUrl || null,
        sortOrder: maxSort + 1,
        isWide: newWide,
        autoImage: newAuto,
      });
    } catch (err) {
      setBusy(false);
      setError(t("error_save_failed") + ": " + apiErrorText(err, t));
      return;
    }
    setBusy(false);
    setNewTr("");
    setNewEn("");
    setNewRu("");
    setNewDe("");
    setNewImageUrl("");
    setNewWide(false);
    setNewAuto(false);
    setAdding(false);
    refresh();
  }

  function startEdit(cat: Category) {
    setEditingId(cat.id);
    setEditTr(cat.name.tr);
    setEditEn(cat.name.en ?? "");
    setEditRu(cat.name.ru ?? "");
    setEditDe(cat.name.de ?? "");
    setEditImageUrl(cat.imageUrl ?? "");
    setEditOriginalImageUrl(cat.imageUrl ?? "");
    setEditWide(cat.isWide);
    setEditAuto(cat.autoImage);
  }

  async function saveEdit(id: string) {
    if (!editTr.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await categoryService.update(restaurant.slug, id, {
        name: {
          tr: editTr.trim(),
          en: editEn.trim() || null,
          ru: editRu.trim() || null,
          de: editDe.trim() || null,
        },
        imageUrl: editImageUrl || null,
        isWide: editWide,
        autoImage: editAuto,
      });
    } catch (err) {
      setBusy(false);
      setError(t("error_save_failed") + ": " + apiErrorText(err, t));
      return;
    }
    setBusy(false);
    if (editOriginalImageUrl && editOriginalImageUrl !== editImageUrl) {
      uploadService.remove(restaurant.slug, editOriginalImageUrl);
    }
    setEditingId(null);
    refresh();
  }

  async function toggleActive(cat: Category) {
    if (locked) return;
    setError(null);
    try {
      // PUT tüm alanları yazar: yalnızca isActive değişse de mevcut değerler gönderilmeli.
      await categoryService.update(restaurant.slug, cat.id, {
        name: cat.name,
        imageUrl: cat.imageUrl,
        isActive: !cat.isActive,
        isWide: cat.isWide,
        autoImage: cat.autoImage,
      });
    } catch (err) {
      setError(t("error_update_failed") + ": " + apiErrorText(err, t));
      return;
    }
    refresh();
  }

  function startEditGuarded(cat: Category) {
    if (locked) return;
    startEdit(cat);
  }

  async function remove(cat: Category) {
    if (locked) return;
    if (!confirm(`"${localizedName(cat, lang)}" ${t("categories_delete_confirm")}`)) return;
    setError(null);
    try {
      await categoryService.remove(restaurant.slug, cat.id);
    } catch (err) {
      setError(t("error_delete_failed") + ": " + apiErrorText(err, t));
      return;
    }
    uploadService.remove(restaurant.slug, cat.imageUrl);
    refresh();
  }

  async function handleDrop(sourceIndex: number, dropIndex: number) {
    const insertAt = sourceIndex < dropIndex ? dropIndex - 1 : dropIndex;
    if (sourceIndex === insertAt) return;
    const reordered = [...categories];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(insertAt, 0, moved);

    const reorderedWithSort = reordered.map((c, i) => ({ ...c, sortOrder: i }));
    setCategories(reorderedWithSort);

    setReordering(true);
    try {
      await categoryService.reorder(
        restaurant.slug,
        reorderedWithSort.map((c) => c.id),
      );
    } catch (err) {
      setError(t("error_reorder_failed") + ": " + apiErrorText(err, t));
      await refresh();
    } finally {
      setReordering(false);
    }
  }

  function indexAtPoint(clientY: number): { index: number; position: "before" | "after" } | null {
    for (let i = 0; i < rowRefs.current.length; i++) {
      const el = rowRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) {
        const position = clientY < rect.top + rect.height / 2 ? "before" : "after";
        return { index: i, position };
      }
    }
    return null;
  }

  // Uzun listede satırı en başa/sona taşıyabilmek için, işaretçi kenardayken sayfa sürekli kayar.
  useDragAutoScroll(dragIndex !== null, (y) => {
    const hit = indexAtPoint(y);
    if (hit) {
      setOverIndex(hit.index);
      setDropPosition(hit.position);
    }
  });

  function startDrag(index: number) {
    if (locked) return;
    setDragIndex(index);
    setOverIndex(index);
  }

  useEffect(() => {
    if (dragIndex === null) return;

    function onMove(e: PointerEvent) {
      setGhostPos({ x: e.clientX, y: e.clientY });
      const hit = indexAtPoint(e.clientY);
      if (hit) {
        setOverIndex(hit.index);
        setDropPosition(hit.position);
      }
    }

    function onUp(e: PointerEvent) {
      const hit = indexAtPoint(e.clientY);
      const index = hit?.index ?? overIndex;
      const position = hit?.position ?? dropPosition;
      if (dragIndex !== null && index !== null) {
        handleDrop(dragIndex, position === "after" ? index + 1 : index);
      }
      setDragIndex(null);
      setOverIndex(null);
      setDropPosition(null);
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

  return (
    <div>
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("categories_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("categories_subtitle")}</p>
        </div>
        <div className="flex gap-2">
          {showLockButton && (
            <button
              onClick={() => setLocked((v) => !v)}
              className={`flex min-w-[108px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
                locked ? "border-border" : "border-accent/50 text-accent"
              }`}
              title={locked ? t("unlock_to_reorder") : t("common_lock_title_unlocked")}
            >
              {locked ? <Lock size={15} /> : <LockOpen size={15} />}
              {locked ? t("common_locked") : t("common_unlocked")}
            </button>
          )}
          <button
            onClick={() => !locked && setAdding((v) => !v)}
            disabled={locked}
            title={locked ? t("unlock_to_add") : undefined}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> {t("categories_new")}
          </button>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {!locked && categories.length > 1 && (
        <p className="mb-2 text-xs text-muted-foreground">{t("categories_reorder_hint")}</p>
      )}

      {adding && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <div>
            <p className="mb-2 text-sm font-medium">{t("common_image")}</p>
            <div className="flex flex-wrap items-center gap-4">
              {newImageUrl ? (
                <Image src={newImageUrl} alt="" width={56} height={56} draggable={false} className="size-14 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <UtensilsCrossed size={20} />
                </div>
              )}
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => triggerUpload("new")}
                  className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                >
                  <Upload size={15} /> {t("common_upload_image")}
                </button>
                {newImageUrl && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setViewingImage(newImageUrl)}
                      className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                    >
                      <Eye size={15} /> {t("common_view")}
                    </button>
                    <button
                      onClick={() => triggerRecrop("new", newImageUrl)}
                      className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                    >
                      <Crop size={15} /> {t("common_edit")}
                    </button>
                  </div>
                )}
              </div>
            </div>
            <label className="mt-3 flex items-center gap-2.5 text-sm">
              <button
                type="button"
                onClick={() => setNewWide((v) => !v)}
                role="switch"
                aria-checked={newWide}
                className={`switch-track shrink-0 ${newWide ? "switch-track-on" : ""}`}
              >
                <span className="switch-knob" />
              </button>
              <span>
                {t("categories_wide")}
                <span className="block text-xs font-normal text-muted-foreground">{t("categories_wide_hint")}</span>
              </span>
            </label>
            <label className="mt-3 flex items-center gap-2.5 text-sm">
              <button
                type="button"
                onClick={() => setNewAuto((v) => !v)}
                role="switch"
                aria-checked={newAuto}
                aria-label={t("categories_auto_image")}
                className={`switch-track shrink-0 ${newAuto ? "switch-track-on" : ""}`}
              >
                <span className="switch-knob" />
              </button>
              <span>
                {t("categories_auto_image")}
                <span className="block text-xs font-normal text-muted-foreground">{t("categories_auto_image_hint")}</span>
              </span>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              autoFocus
              value={newTr}
              onChange={(e) => setNewTr(e.target.value)}
              placeholder="Kategori adı (TR) *"
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
            <input
              value={newEn}
              onChange={(e) => setNewEn(e.target.value)}
              placeholder="Category name (EN)"
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
            <input
              value={newRu}
              onChange={(e) => setNewRu(e.target.value)}
              placeholder="Название категории (RU)"
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
            <input
              value={newDe}
              onChange={(e) => setNewDe(e.target.value)}
              placeholder="Kategoriename (DE)"
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
          <div className="flex gap-2">
            <button
              disabled={busy || !newTr.trim()}
              onClick={handleAdd}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {t("common_save")}
            </button>
            <button
              onClick={() => {
                if (newImageUrl) uploadService.remove(restaurant.slug, newImageUrl);
                setNewImageUrl("");
                setAdding(false);
              }}
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium"
            >
              {t("common_cancel")}
            </button>
          </div>
        </div>
      )}

      {categories.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t("categories_empty_cta")}</p>
      ) : (
        <div className={`flex flex-col gap-2 ${dragIndex !== null ? "select-none" : ""}`}>
          {categories.map((cat, i) => (
            <div key={cat.id} className="flex flex-col gap-2">
              {dragIndex !== null && dragIndex !== i && overIndex === i && dropPosition === "before" && (
                <div className="h-1 rounded-full bg-accent shadow-[var(--shadow-glow)]" />
              )}
              <div
                ref={(el) => {
                  rowRefs.current[i] = el;
                }}
                className={`flex items-center gap-3 rounded-xl border bg-card p-3 transition-opacity ${!cat.isActive ? "opacity-50" : ""} ${dragIndex === i ? "opacity-40" : ""} border-border`}
                style={{ touchAction: dragIndex !== null ? "none" : undefined }}
              >
              {!locked && !reordering && (
                <span
                  onPointerDown={() => startDrag(i)}
                  className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
                >
                  <GripVertical size={17} />
                </span>
              )}

              {editingId === cat.id ? (
                <div className="flex flex-1 flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-4">
                    {editImageUrl ? (
                      <Image src={editImageUrl} alt="" width={48} height={48} draggable={false} className="size-12 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <UtensilsCrossed size={18} />
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => triggerUpload(cat.id)}
                        className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium"
                      >
                        <Upload size={13} /> {t("common_upload_image")}
                      </button>
                      {editImageUrl && (
                        <>
                          <button
                            onClick={() => setViewingImage(editImageUrl)}
                            className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium"
                          >
                            <Eye size={13} /> {t("common_view")}
                          </button>
                          <button
                            onClick={() => triggerRecrop(cat.id, editImageUrl)}
                            className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium"
                          >
                            <Crop size={13} /> {t("common_edit")}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setEditWide((v) => !v)}
                      role="switch"
                      aria-checked={editWide}
                      className={`switch-track shrink-0 ${editWide ? "switch-track-on" : ""}`}
                    >
                      <span className="switch-knob" />
                    </button>
                    {t("categories_wide")}
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setEditAuto((v) => !v)}
                      role="switch"
                      aria-checked={editAuto}
                      aria-label={t("categories_auto_image")}
                      className={`switch-track shrink-0 ${editAuto ? "switch-track-on" : ""}`}
                    >
                      <span className="switch-knob" />
                    </button>
                    <span>
                      {t("categories_auto_image")}
                      <span className="block text-muted-foreground">{t("categories_auto_image_hint")}</span>
                    </span>
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      autoFocus
                      value={editTr}
                      onChange={(e) => setEditTr(e.target.value)}
                      placeholder="TR"
                      className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                    />
                    <input
                      value={editEn}
                      onChange={(e) => setEditEn(e.target.value)}
                      placeholder="EN"
                      className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                    />
                    <input
                      value={editRu}
                      onChange={(e) => setEditRu(e.target.value)}
                      placeholder="RU"
                      className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                    />
                    <input
                      value={editDe}
                      onChange={(e) => setEditDe(e.target.value)}
                      placeholder="DE"
                      className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                    />
                    <div className="col-span-1 flex gap-1 sm:col-span-2">
                      <button onClick={() => saveEdit(cat.id)} className="rounded-lg accent-gradient p-1.5 text-accent-foreground">
                        <Check size={16} />
                      </button>
                      <button
                        onClick={() => {
                          if (editImageUrl && editImageUrl !== editOriginalImageUrl) {
                            uploadService.remove(restaurant.slug, editImageUrl);
                          }
                          setEditingId(null);
                        }}
                        className="rounded-lg border border-border p-1.5"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {cat.imageUrl ? (
                    <Image src={cat.imageUrl} alt="" width={48} height={48} draggable={false} className="size-12 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <UtensilsCrossed size={18} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{cat.name.tr}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {[cat.name.en, cat.name.ru, cat.name.de].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleActive(cat)}
                    disabled={locked}
                    className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? t("unlock_to_toggle") : cat.isActive ? t("products_hide") : t("products_show")}
                  >
                    {cat.isActive ? <Eye size={17} /> : <EyeOff size={17} />}
                  </button>
                  <button
                    onClick={() => startEditGuarded(cat)}
                    disabled={locked}
                    className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? t("unlock_to_edit") : undefined}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => remove(cat)}
                    disabled={locked}
                    className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? t("unlock_to_delete") : undefined}
                  >
                    <Trash2 size={17} />
                  </button>
                </>
              )}
              </div>
              {dragIndex !== null && dragIndex !== i && overIndex === i && dropPosition === "after" && (
                <div className="h-1 rounded-full bg-accent shadow-[var(--shadow-glow)]" />
              )}
            </div>
          ))}
        </div>
      )}

      {(cropFile || recropUrl) && (
        <ImageCropModal
          source={cropFile ?? recropUrl!}
          // Normal kart ~5:4; duble kart menüde iki kat genişlikte (~2.5:1) olduğundan ona göre kırpılır.
          aspect={(cropContext === "new" ? newWide : editWide) ? WIDE_CROP_ASPECT : NORMAL_CROP_ASPECT}
          roundedClassName="rounded-2xl"
          onCancel={() => {
            setCropFile(null);
            setRecropUrl(null);
            setCropContext(null);
          }}
          onCropped={handleCropped}
        />
      )}

      {viewingImage && (
        <ImageViewerModal src={viewingImage} onClose={() => setViewingImage(null)} closeLabel={t("common_close")} />
      )}

      {dragIndex !== null && ghostPos && categories[dragIndex] && (
        <div
          className="pointer-events-none fixed z-50 flex w-64 items-center gap-3 rounded-xl border border-accent/50 bg-card p-3 opacity-90 shadow-[var(--shadow-glow)]"
          style={{ left: ghostPos.x + 16, top: ghostPos.y - 24 }}
        >
          {categories[dragIndex].imageUrl ? (
            <Image
              src={categories[dragIndex].imageUrl!}
              alt=""
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-lg object-cover"
            />
          ) : (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <UtensilsCrossed size={16} />
            </div>
          )}
          <p className="truncate text-sm font-medium">{categories[dragIndex].name.tr}</p>
        </div>
      )}
    </div>
  );
}
