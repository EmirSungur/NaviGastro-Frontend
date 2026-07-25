"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tag } from "@/lib/types";
import { Plus, Pencil, Trash2, X, Check, Lock, LockOpen } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant-context";
import ColorWheelPicker from "./ColorWheelPicker";

const DEFAULT_COLOR = "#64748b";
const DEFAULT_EMOJI = "🏷️";

export default function TagsClient({ initialTags }: { initialTags: Tag[] }) {
  const supabase = createClient();
  const restaurant = useRestaurant();
  const [tags, setTags] = useState(initialTags);
  const [locked, setLocked] = useState(true);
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

  async function refresh() {
    const { data } = await supabase.from("tags").select("*").order("sort_order", { ascending: true });
    setTags((data as Tag[]) ?? []);
  }

  async function handleAdd() {
    if (!newTr.trim()) return;
    setBusy(true);
    setError(null);
    const maxSort = tags.reduce((m, t) => Math.max(m, t.sort_order), -1);
    const { error: err } = await supabase.from("tags").insert({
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
      restaurant_id: restaurant.id,
    });
    setBusy(false);
    if (err) {
      setError("Kaydedilemedi: " + err.message);
      return;
    }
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
    const { error: err } = await supabase
      .from("tags")
      .update({
        name: {
          tr: editTr.trim(),
          en: editEn.trim() || null,
          ru: editRu.trim() || null,
          de: editDe.trim() || null,
        },
        emoji: editEmoji.trim() || DEFAULT_EMOJI,
        color: editColor,
        is_quick_filter: editQuickFilter,
      })
      .eq("id", id);
    setBusy(false);
    if (err) {
      setError("Kaydedilemedi: " + err.message);
      return;
    }
    setEditingId(null);
    refresh();
  }

  async function remove(t: Tag) {
    if (locked) return;
    if (!confirm(`"${t.name.tr}" etiketini silmek istediğinize emin misiniz? Ürünlerden de kaldırılacaktır.`)) return;
    setError(null);
    const { error: err } = await supabase.from("tags").delete().eq("id", t.id);
    if (err) {
      setError("Silinemedi: " + err.message);
      return;
    }
    refresh();
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Etiketler</h1>
          <p className="text-sm text-muted-foreground">
            Ürünlerde kullanabileceğiniz etiketleri yönetin. İstediğinizi menüde hızlı filtre olarak gösterebilirsiniz.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setLocked((v) => !v)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
              locked ? "border-border" : "border-accent/50 text-accent"
            }`}
            title={locked ? "İşlem yapmak için kilidi açın" : "Kilitle"}
          >
            {locked ? <Lock size={15} /> : <LockOpen size={15} />}
            {locked ? "Kilitli" : "Kilit Açık"}
          </button>
          <button
            onClick={() => !locked && setAdding((v) => !v)}
            disabled={locked}
            title={locked ? "Eklemek için kilidi açın" : undefined}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> Yeni Etiket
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
              <span className="text-xs text-muted-foreground">Renk</span>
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
              Menüde hızlı filtre olarak göster
            </label>
            <p className="mt-1 pl-[3.25rem] text-xs text-muted-foreground">
              Açıkken bu etiket, müşteri menüsünde arama çubuğunun altında dokunulabilir bir filtre
              olarak görünür (Popüler/Yeni gibi).
            </p>
          </div>
          <div className="flex gap-2">
            <button
              disabled={busy || !newTr.trim()}
              onClick={handleAdd}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              Kaydet
            </button>
            <button onClick={() => setAdding(false)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              Vazgeç
            </button>
          </div>
        </div>
      )}

      {tags.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          Henüz etiket eklenmedi. Başlamak için &quot;Yeni Etiket&quot; butonuna tıklayın.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {tags.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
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
                    title="Açıkken bu etiket, müşteri menüsünde arama çubuğunun altında dokunulabilir bir filtre olarak görünür (Popüler/Yeni gibi)."
                    className={`flex shrink-0 flex-col items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium ${
                      editQuickFilter ? "border-accent/50 text-accent" : "border-border text-muted-foreground"
                    }`}
                  >
                    <span className={`switch-track ${editQuickFilter ? "switch-track-on" : ""}`}>
                      <span className="switch-knob" />
                    </span>
                    Hızlı filtre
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
                          Hızlı filtre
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
                    title={locked ? "Düzenlemek için kilidi açın" : undefined}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    onClick={() => remove(t)}
                    disabled={locked}
                    className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                    title={locked ? "Silmek için kilidi açın" : undefined}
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
