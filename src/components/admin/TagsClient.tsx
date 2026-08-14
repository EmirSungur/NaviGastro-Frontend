"use client";

import { useEffect, useRef, useState } from "react";
import * as tagService from "@/services/tagService";
import type { Tag } from "@/lib/types";
import { Plus, Pencil, Trash2, X, Check, Lock, LockOpen, GripVertical } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant-context";
import ColorWheelPicker from "./ColorWheelPicker";
import { useAdminLang } from "@/lib/admin-i18n";
import { useEditLock } from "@/lib/edit-lock";

const DEFAULT_COLOR = "#64748b";
const DEFAULT_EMOJI = "🏷️";

export default function TagsClient({ initialTags }: { initialTags: Tag[] }) {
  const restaurant = useRestaurant();
  const { t: tt } = useAdminLang();
  const [tags, setTags] = useState(initialTags);
  const { locked, setLocked, showLockButton } = useEditLock();
  const [adding, setAdding] = useState(false);
  const [newTr, setNewTr] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newRu, setNewRu] = useState("");
  const [newDe, setNewDe] = useState("");
  const [newEmoji, setNewEmoji] = useState(DEFAULT_EMOJI);
  const [newColor, setNewColor] = useState(DEFAULT_COLOR);
  const [newQuickFilter, setNewQuickFilter] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTr, setEditTr] = useState("");
  const [editEn, setEditEn] = useState("");
  const [editRu, setEditRu] = useState("");
  const [editDe, setEditDe] = useState("");
  const [editEmoji, setEditEmoji] = useState(DEFAULT_EMOJI);
  const [editColor, setEditColor] = useState(DEFAULT_COLOR);
  const [editQuickFilter, setEditQuickFilter] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickingNewColor, setPickingNewColor] = useState(false);
  const [pickingEditColor, setPickingEditColor] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [dropPosition, setDropPosition] = useState<"before" | "after" | null>(null);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const [reordering, setReordering] = useState(false);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);

  async function refresh() {
    const data = await tagService.list(restaurant.slug);
    setTags(data);
  }

  async function handleAdd() {
    if (!newTr.trim()) return;
    setBusy(true);
    setError(null);
    const maxSort = tags.reduce((m, t) => Math.max(m, t.sort_order), -1);
    try {
      await tagService.create(restaurant.slug, {
        name: {
          tr: newTr.trim(),
          en: newEn.trim() || null,
          ru: newRu.trim() || null,
          de: newDe.trim() || null,
        },
        emoji: newEmoji.trim() || DEFAULT_EMOJI,
        color: newColor,
        is_quick_filter: newQuickFilter,
        sort_order: maxSort + 1,
      });
    } catch (err) {
      setBusy(false);
      setError(tt("error_save_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      return;
    }
    setBusy(false);
    setNewTr("");
    setNewEn("");
    setNewRu("");
    setNewDe("");
    setNewEmoji(DEFAULT_EMOJI);
    setNewColor(DEFAULT_COLOR);
    setNewQuickFilter(false);
    setAdding(false);
    refresh();
  }

  function startEdit(t: Tag) {
    if (locked) return;
    setEditingId(t.id);
    setEditTr(t.name.tr);
    setEditEn(t.name.en ?? "");
    setEditRu(t.name.ru ?? "");
    setEditDe(t.name.de ?? "");
    setEditEmoji(t.emoji);
    setEditColor(t.color);
    setEditQuickFilter(t.is_quick_filter);
  }

  async function saveEdit(id: string) {
    if (!editTr.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await tagService.update(restaurant.slug, id, {
        name: {
          tr: editTr.trim(),
          en: editEn.trim() || null,
          ru: editRu.trim() || null,
          de: editDe.trim() || null,
        },
        emoji: editEmoji.trim() || DEFAULT_EMOJI,
        color: editColor,
        is_quick_filter: editQuickFilter,
      });
    } catch (err) {
      setBusy(false);
      setError(tt("error_save_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      return;
    }
    setBusy(false);
    setEditingId(null);
    refresh();
  }

  async function handleDrop(sourceIndex: number, dropIndex: number) {
    const insertAt = sourceIndex < dropIndex ? dropIndex - 1 : dropIndex;
    if (sourceIndex === insertAt) return;
    const reordered = [...tags];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(insertAt, 0, moved);

    const reorderedWithSort = reordered.map((tg, i) => ({ ...tg, sort_order: i }));
    setTags(reorderedWithSort);

    setReordering(true);
    try {
      await tagService.reorder(
        restaurant.slug,
        reorderedWithSort.map((tg) => tg.id),
      );
    } catch (err) {
      setError(tt("error_reorder_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      await refresh();
    } finally {
      setReordering(false);
    }
  }

  function startDrag(index: number) {
    if (locked) return;
    setDragIndex(index);
    setOverIndex(index);
  }

  useEffect(() => {
    if (dragIndex === null) return;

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

    function onMove(e: PointerEvent) {
      setGhostPos({ x: e.clientX, y: e.clientY });
      const hit = indexAtPoint(e.clientY);
      if (hit) {
        setOverIndex(hit.index);
        setDropPosition(hit.position);
      }
      // Ekran kenarına yaklaşınca otomatik kaydır, uzun listelerde alt/üst satırlara erişilebilsin.
      const EDGE = 80;
      if (e.clientY < EDGE) window.scrollBy(0, -14);
      else if (e.clientY > window.innerHeight - EDGE) window.scrollBy(0, 14);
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

  async function remove(t: Tag) {
    if (locked) return;
    if (!confirm(`"${t.name.tr}" ${tt("tags_delete_confirm")}`)) return;
    setError(null);
    try {
      await tagService.remove(restaurant.slug, t.id);
    } catch (err) {
      setError(tt("error_delete_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      return;
    }
    refresh();
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{tt("tags_title")}</h1>
          <p className="text-sm text-muted-foreground">{tt("tags_subtitle")}</p>
        </div>
        <div className="flex gap-2">
          {showLockButton && (
            <button
              onClick={() => setLocked((v) => !v)}
              className={`flex min-w-[108px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
                locked ? "border-border" : "border-accent/50 text-accent"
              }`}
              title={locked ? tt("common_lock_title_locked") : tt("common_lock_title_unlocked")}
            >
              {locked ? <Lock size={15} /> : <LockOpen size={15} />}
              {locked ? tt("common_locked") : tt("common_unlocked")}
            </button>
          )}
          <button
            onClick={() => !locked && setAdding((v) => !v)}
            disabled={locked}
            title={locked ? tt("unlock_to_add") : undefined}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> {tt("tags_new")}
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
              <span className="text-xs text-muted-foreground">{tt("allergens_color")}</span>
              {pickingNewColor && (
                <ColorWheelPicker value={newColor} onChange={setNewColor} onClose={() => setPickingNewColor(false)} />
              )}
            </div>
            <input
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              placeholder="🏷️"
              maxLength={4}
              className="w-14 shrink-0 rounded-lg border border-border bg-background px-2 py-2 text-center text-lg outline-none ring-accent/30 focus:ring-2"
            />
            <div className="grid flex-1 gap-2 sm:grid-cols-2">
              <input
                autoFocus
                value={newTr}
                onChange={(e) => setNewTr(e.target.value)}
                placeholder="Etiket adı (TR) *"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
              <input
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder="Tag name (EN)"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
              <input
                value={newRu}
                onChange={(e) => setNewRu(e.target.value)}
                placeholder="Название тега (RU)"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
              <input
                value={newDe}
                onChange={(e) => setNewDe(e.target.value)}
                placeholder="Tagname (DE)"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
          </div>
          <div>
            <label className="flex items-center gap-2.5 text-sm">
              <button
                type="button"
                onClick={() => setNewQuickFilter((v) => !v)}
                role="switch"
                aria-checked={newQuickFilter}
                className={`switch-track shrink-0 ${newQuickFilter ? "switch-track-on" : ""}`}
              >
                <span className="switch-knob" />
              </button>
              {tt("tags_show_as_quick_filter")}
            </label>
            <p className="mt-1 pl-[3.25rem] text-xs text-muted-foreground">{tt("tags_quick_filter_hint")}</p>
          </div>
          <div className="flex gap-2">
            <button
              disabled={busy || !newTr.trim()}
              onClick={handleAdd}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {tt("common_save")}
            </button>
            <button onClick={() => setAdding(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              {tt("common_cancel")}
            </button>
          </div>
        </div>
      )}

      {!locked && tags.length > 1 && (
        <p className="mb-2 text-xs text-muted-foreground">{tt("categories_reorder_hint")}</p>
      )}

      {tags.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{tt("tags_empty_cta")}</p>
      ) : (
        <div className={`flex flex-col gap-2 ${dragIndex !== null ? "select-none" : ""}`}>
          {tags.map((t, i) => (
            <div key={t.id} className="flex flex-col gap-2">
              {dragIndex !== null && dragIndex !== i && overIndex === i && dropPosition === "before" && (
                <div className="h-1 rounded-full bg-accent shadow-[var(--shadow-glow)]" />
              )}
              <div
                ref={(el) => {
                  rowRefs.current[i] = el;
                }}
                className={`flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 transition-opacity ${dragIndex === i ? "opacity-40" : ""}`}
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
              {editingId === t.id ? (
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
                  <input
                    value={editEmoji}
                    onChange={(e) => setEditEmoji(e.target.value)}
                    maxLength={4}
                    className="w-12 shrink-0 rounded-lg border border-border bg-background px-2 py-1.5 text-center text-lg outline-none ring-accent/30 focus:ring-2"
                  />
                  <button
                    type="button"
                    onClick={() => setEditQuickFilter((v) => !v)}
                    role="switch"
                    aria-checked={editQuickFilter}
                    title={tt("tags_quick_filter_hint")}
                    className="flex shrink-0 items-center gap-2"
                  >
                    <span className={`switch-track shrink-0 ${editQuickFilter ? "switch-track-on" : ""}`}>
                      <span className="switch-knob" />
                    </span>
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${editQuickFilter ? "text-accent" : "text-muted-foreground"}`}
                    >
                      {tt("tags_quick_filter")}
                    </span>
                  </button>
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
                    <button onClick={() => saveEdit(t.id)} className="rounded-lg accent-gradient p-1.5 text-accent-foreground">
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
                    className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-white/10 text-xl"
                    style={{ backgroundColor: t.color }}
                  >
                    {t.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {t.name.tr}
                      {t.is_quick_filter && (
                        <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {tt("tags_quick_filter")}
                        </span>
                      )}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {[t.name.en, t.name.ru, t.name.de].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <button
                    onClick={() => startEdit(t)}
                    disabled={locked}
                    className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? tt("unlock_to_edit") : undefined}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => remove(t)}
                    disabled={locked}
                    className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? tt("unlock_to_delete") : undefined}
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

      {dragIndex !== null && ghostPos && tags[dragIndex] && (
        <div
          className="pointer-events-none fixed z-50 flex w-64 items-center gap-3 rounded-xl border border-accent/50 bg-card p-3 opacity-90 shadow-[var(--shadow-glow)]"
          style={{ left: ghostPos.x + 16, top: ghostPos.y - 24 }}
        >
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-lg"
            style={{ backgroundColor: tags[dragIndex].color }}
          >
            {tags[dragIndex].emoji}
          </span>
          <p className="truncate text-sm font-medium">{tags[dragIndex].name.tr}</p>
        </div>
      )}
    </div>
  );
}
