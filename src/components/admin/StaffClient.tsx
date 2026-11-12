"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Camera, Check, Crop, Lock, LockOpen, Pencil, Plus, Trash2, User } from "lucide-react";
import { apiErrorText } from "@/lib/api-error-text";
import { useAdminLang } from "@/lib/admin-i18n";
import { useAppConfig } from "@/lib/app-config";
import { useEditLock } from "@/lib/edit-lock";
import { useRestaurant } from "@/lib/restaurant-context";
import type { StaffMember } from "@/lib/types";
import { imageTooLarge, imageTooLargeText } from "@/lib/upload-limits";
import * as staffService from "@/services/staffService";
import * as uploadService from "@/services/uploadService";
import ImageCropModal from "./ImageCropModal";

const inputClass =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2";

/** Personel fotoğrafı: dikey (vesikalık, 3:4) dikdörtgen. Fotoğraf yoksa kişi ikonu. */
function Photo({ url, name, width }: { url: string | null; name: string; width: number }) {
  const height = Math.round((width * 4) / 3);
  return url ? (
    <Image src={url} alt={name} width={width} height={height} className="rounded-lg object-cover" style={{ width, height }} />
  ) : (
    <span
      className="flex items-center justify-center rounded-lg bg-muted text-muted-foreground"
      style={{ width, height }}
      aria-hidden
    >
      <User size={width * 0.45} />
    </span>
  );
}

/** Müşteri değerlendirme formunda seçilen personel (fotoğraf + ad soyad) listesi. */
export default function StaffClient({
  initialStaff,
  feedbackEnabled,
}: {
  initialStaff: StaffMember[];
  feedbackEnabled: boolean;
}) {
  const restaurant = useRestaurant();
  const appConfig = useAppConfig();
  const { t, tf } = useAdminLang();
  const { locked, setLocked, showLockButton } = useEditLock();
  const [staff, setStaff] = useState(initialStaff);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [originalPhotoUrl, setOriginalPhotoUrl] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  /** Mevcut fotoğrafı yeniden kırpmak için: yeni dosya seçmeden, yüklü görselin adresiyle kırpma açılır. */
  const [recropUrl, setRecropUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function openForm(member?: StaffMember) {
    if (locked) return;
    setError(null);
    setEditingId(member?.id ?? null);
    setName(member?.fullName ?? "");
    setPhotoUrl(member?.photoUrl ?? null);
    setOriginalPhotoUrl(member?.photoUrl ?? null);
    setFormOpen(true);
  }

  function closeForm() {
    // Bu formda yüklenip kaydedilmemiş yeni fotoğraf diskte artık gereksiz.
    if (photoUrl && photoUrl !== originalPhotoUrl) uploadService.remove(restaurant.slug, photoUrl);
    setFormOpen(false);
    setEditingId(null);
    setName("");
    setPhotoUrl(null);
    setOriginalPhotoUrl(null);
    setError(null);
  }

  async function handleCropped(blob: Blob) {
    setCropFile(null);
    setRecropUrl(null);
    if (imageTooLarge(blob, appConfig?.maxImageBytes)) {
      setError(imageTooLargeText(t("error_image_too_large"), appConfig?.maxImageBytes));
      return;
    }
    setBusy(true);
    try {
      const url = await uploadService.upload(restaurant.slug, "staff", blob);
      // Aynı formda art arda fotoğraf değiştirilirse ara görsel de silinir.
      if (photoUrl && photoUrl !== originalPhotoUrl) uploadService.remove(restaurant.slug, photoUrl);
      setPhotoUrl(url);
    } catch (err) {
      setError(t("error_upload_failed") + ": " + apiErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    if (locked || !name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const payload = { fullName: name.trim(), photoUrl };
      if (editingId) {
        const updated = await staffService.update(restaurant.slug, editingId, payload);
        setStaff((list) => list.map((s) => (s.id === editingId ? updated : s)));
      } else {
        const created = await staffService.create(restaurant.slug, payload);
        setStaff((list) => [...list, created]);
      }
      setFormOpen(false);
      setEditingId(null);
      setName("");
      setPhotoUrl(null);
      setOriginalPhotoUrl(null);
    } catch (err) {
      setError(apiErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(member: StaffMember) {
    if (locked) return;
    if (!window.confirm(tf("staff_delete_confirm", { name: member.fullName }))) return;
    setBusy(true);
    setError(null);
    try {
      await staffService.remove(restaurant.slug, member.id);
      setStaff((list) => list.filter((s) => s.id !== member.id));
    } catch (err) {
      setError(apiErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function move(index: number, delta: -1 | 1) {
    if (locked) return;
    const target = index + delta;
    if (target < 0 || target >= staff.length) return;
    const next = [...staff];
    [next[index], next[target]] = [next[target], next[index]];
    const previous = staff;
    setStaff(next);
    try {
      await staffService.reorder(restaurant.slug, next.map((s) => s.id));
    } catch (err) {
      setStaff(previous);
      setError(apiErrorText(err, t));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("staff_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("staff_desc")}</p>
        </div>
        <div className="flex items-center gap-2">
          {showLockButton && (
            <button
              onClick={() => setLocked((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium ${
                locked ? "border-border" : "border-accent/50 text-accent"
              }`}
              title={locked ? t("common_lock_title_locked") : t("common_lock_title_unlocked")}
            >
              {locked ? <Lock size={15} /> : <LockOpen size={15} />}
              {locked ? t("common_locked") : t("common_unlocked")}
            </button>
          )}
          {/* Form açıkken iptal zaten formun içinde: üstteki ekle düğmesi gizlenir */}
          {!formOpen && (
            <button
              onClick={() => openForm()}
              disabled={locked}
              title={locked ? t("unlock_to_add") : undefined}
              className="flex items-center gap-1.5 rounded-lg accent-gradient px-3 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              <Plus size={15} />
              {t("staff_add")}
            </button>
          )}
        </div>
      </div>

      {!feedbackEnabled && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">{t("staff_feedback_off")}</p>
      )}

      {error && <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-500">{error}</p>}

      {formOpen && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
              className="group relative rounded-lg"
              aria-label={t("staff_photo_hint")}
            >
              <Photo url={photoUrl} name={name} width={120} />
              <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Camera size={22} />
              </span>
            </button>
            <p className="-mt-2 text-center text-xs text-muted-foreground">{t("staff_photo_hint")}</p>
            <div className="-mt-2 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                <Camera size={14} />
                {photoUrl ? t("staff_photo_change") : t("common_add_photo")}
              </button>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => setRecropUrl(photoUrl)}
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
                >
                  <Crop size={14} />
                  {t("common_edit")}
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) setCropFile(file);
                e.target.value = "";
              }}
            />
            <div className="w-full max-w-sm">
              <label htmlFor="staff-name" className="mb-1 block text-center text-sm font-medium">
                {t("staff_name")}
              </label>
              <input
                id="staff-name"
                autoFocus
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void handleSave()}
                placeholder={t("staff_name_placeholder")}
                className={`${inputClass} text-center`}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={closeForm} className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
              {t("common_cancel")}
            </button>
            <button
              onClick={() => void handleSave()}
              disabled={busy || !name.trim()}
              className="flex items-center gap-1.5 rounded-lg accent-gradient px-3 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              <Check size={15} />
              {busy ? t("common_saving") : t("common_save")}
            </button>
          </div>
        </div>
      )}

      {staff.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {t("staff_empty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {staff.map((member, i) => (
            <li key={member.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <Photo url={member.photoUrl} name={member.fullName} width={42} />
              <span className="min-w-0 flex-1 truncate font-medium">{member.fullName}</span>
              <div className="flex shrink-0 items-center gap-1 text-muted-foreground">
                <button
                  onClick={() => void move(i, -1)}
                  disabled={locked || i === 0}
                  aria-label={t("staff_move_up")}
                  title={t("staff_move_up")}
                  className="rounded-md p-1.5 hover:bg-muted hover:text-foreground disabled:opacity-30"
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  onClick={() => void move(i, 1)}
                  disabled={locked || i === staff.length - 1}
                  aria-label={t("staff_move_down")}
                  title={t("staff_move_down")}
                  className="rounded-md p-1.5 hover:bg-muted hover:text-foreground disabled:opacity-30"
                >
                  <ArrowDown size={16} />
                </button>
                <button
                  onClick={() => openForm(member)}
                  disabled={locked}
                  aria-label={t("common_edit")}
                  title={t("common_edit")}
                  className="rounded-md p-1.5 hover:bg-muted hover:text-foreground disabled:opacity-30"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => void handleDelete(member)}
                  disabled={locked || busy}
                  aria-label={tf("staff_delete_confirm", { name: member.fullName })}
                  className="rounded-md p-1.5 text-red-500 hover:bg-red-500/10 disabled:opacity-30"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(cropFile || recropUrl) && (
        <ImageCropModal
          source={cropFile ?? recropUrl!}
          aspect={3 / 4}
          roundedClassName="rounded-xl"
          onCancel={() => {
            setCropFile(null);
            setRecropUrl(null);
          }}
          onCropped={handleCropped}
        />
      )}
    </div>
  );
}
