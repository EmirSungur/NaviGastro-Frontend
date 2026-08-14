"use client";

import { useState } from "react";
import * as allergenService from "@/services/allergenService";
import type { Allergen } from "@/lib/types";
import { Plus, Pencil, Trash2, X, Check, Lock, LockOpen } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant-context";
import ColorWheelPicker from "./ColorWheelPicker";
import { useAdminLang } from "@/lib/admin-i18n";
import { useEditLock } from "@/lib/edit-lock";

const DEFAULT_COLOR = "#ef4444";

export default function AllergensClient({ initialAllergens }: { initialAllergens: Allergen[] }) {
  const restaurant = useRestaurant();
  const { t } = useAdminLang();
  const [allergens, setAllergens] = useState(initialAllergens);
  const { locked, setLocked, showLockButton } = useEditLock();
  const [adding, setAdding] = useState(false);
  const [newTr, setNewTr] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newRu, setNewRu] = useState("");
  const [newDe, setNewDe] = useState("");
  const [newColor, setNewColor] = useState(DEFAULT_COLOR);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTr, setEditTr] = useState("");
  const [editEn, setEditEn] = useState("");
  const [editRu, setEditRu] = useState("");
  const [editDe, setEditDe] = useState("");
  const [editColor, setEditColor] = useState(DEFAULT_COLOR);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickingNewColor, setPickingNewColor] = useState(false);
  const [pickingEditColor, setPickingEditColor] = useState(false);

  async function refresh() {
    const data = await allergenService.list(restaurant.slug);
    setAllergens(data);
  }

  async function handleAdd() {
    if (!newTr.trim()) return;
    setBusy(true);
    setError(null);
    const maxSort = allergens.reduce((m, a) => Math.max(m, a.sort_order), -1);
    try {
      await allergenService.create(restaurant.slug, {
        name: {
          tr: newTr.trim(),
          en: newEn.trim() || null,
          ru: newRu.trim() || null,
          de: newDe.trim() || null,
        },
        color: newColor,
        sort_order: maxSort + 1,
      });
    } catch (err) {
      setBusy(false);
      setError(t("error_save_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      return;
    }
    setBusy(false);
    setNewTr("");
    setNewEn("");
    setNewRu("");
    setNewDe("");
    setNewColor(DEFAULT_COLOR);
    setAdding(false);
    refresh();
  }

  function startEdit(a: Allergen) {
    if (locked) return;
    setEditingId(a.id);
    setEditTr(a.name.tr);
    setEditEn(a.name.en ?? "");
    setEditRu(a.name.ru ?? "");
    setEditDe(a.name.de ?? "");
    setEditColor(a.color);
  }

  async function saveEdit(id: string) {
    if (!editTr.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await allergenService.update(restaurant.slug, id, {
        name: {
          tr: editTr.trim(),
          en: editEn.trim() || null,
          ru: editRu.trim() || null,
          de: editDe.trim() || null,
        },
        color: editColor,
      });
    } catch (err) {
      setBusy(false);
      setError(t("error_save_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      return;
    }
    setBusy(false);
    setEditingId(null);
    refresh();
  }

  async function remove(a: Allergen) {
    if (locked) return;
    if (!confirm(`"${a.name.tr}" ${t("allergens_delete_confirm")}`)) return;
    setError(null);
    try {
      await allergenService.remove(restaurant.slug, a.id);
    } catch (err) {
      setError(t("error_delete_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      return;
    }
    refresh();
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("allergens_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("allergens_subtitle")}</p>
        </div>
        <div className="flex gap-2">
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
          <button
            onClick={() => !locked && setAdding((v) => !v)}
            disabled={locked}
            title={locked ? t("unlock_to_add") : undefined}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> {t("allergens_new")}
          </button>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {adding && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="relative flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => setPickingNewColor((v) => !v)}
                className="size-12 cursor-pointer rounded-lg border border-border"
                style={{ background: newColor }}
              />
              <span className="text-xs text-muted-foreground">{t("allergens_color")}</span>
              {pickingNewColor && (
                <ColorWheelPicker value={newColor} onChange={setNewColor} onClose={() => setPickingNewColor(false)} />
              )}
            </div>
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              <input
                autoFocus
                value={newTr}
                onChange={(e) => setNewTr(e.target.value)}
                placeholder="Alerjen adı (TR) *"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
              <input
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder="Allergen name (EN)"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
              <input
                value={newRu}
                onChange={(e) => setNewRu(e.target.value)}
                placeholder="Название аллергена (RU)"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
              <input
                value={newDe}
                onChange={(e) => setNewDe(e.target.value)}
                placeholder="Allergenname (DE)"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              disabled={busy || !newTr.trim()}
              onClick={handleAdd}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {t("common_save")}
            </button>
            <button onClick={() => setAdding(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              {t("common_cancel")}
            </button>
          </div>
        </div>
      )}

      {allergens.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t("allergens_empty_cta")}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {allergens.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
              {editingId === a.id ? (
                <>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setPickingEditColor((v) => !v)}
                      className="size-10 shrink-0 cursor-pointer rounded-lg border border-border"
                      style={{ background: editColor }}
                    />
                    {pickingEditColor && (
                      <ColorWheelPicker
                        value={editColor}
                        onChange={setEditColor}
                        onClose={() => setPickingEditColor(false)}
                      />
                    )}
                  </div>
                  <div className="grid min-w-[180px] flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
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
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => saveEdit(a.id)} className="rounded-lg accent-gradient p-1.5 text-accent-foreground">
                      <Check size={16} />
                    </button>
                    <button onClick={() => setEditingId(null)} className="rounded-lg border border-border p-1.5">
                      <X size={16} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span
                    className="size-12 shrink-0 rounded-lg border border-white/10"
                    style={{ backgroundColor: a.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{a.name.tr}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {[a.name.en, a.name.ru, a.name.de].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(a)}
                    disabled={locked}
                    className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? t("unlock_to_edit") : undefined}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => remove(a)}
                    disabled={locked}
                    className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? t("unlock_to_delete") : undefined}
                  >
                    <Trash2 size={17} />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
