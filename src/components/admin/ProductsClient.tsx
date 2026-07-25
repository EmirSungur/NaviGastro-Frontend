"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import type { Allergen, Category, Product, Tag } from "@/lib/types";
import { Plus, Pencil, Trash2, Eye, EyeOff, UtensilsCrossed, GripVertical, Search, Lock, LockOpen } from "lucide-react";
import ProductForm from "./ProductForm";
import { deleteMenuImage } from "@/lib/supabase/storage";

export default function ProductsClient({
  initialProducts,
  categories,
  allergens,
  tags,
}: {
  initialProducts: Product[];
  categories: Category[];
  allergens: Allergen[];
  tags: Tag[];
}) {
  const supabase = createClient();
  const [products, setProducts] = useState(initialProducts);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [dropPosition, setDropPosition] = useState<"before" | "after" | null>(null);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const [reordering, setReordering] = useState(false);
  const [query, setQuery] = useState("");
  const [locked, setLocked] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reorderEnabled = filterCategory !== "all" && !query.trim() && !locked && !reordering;
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    let list = products;
    if (filterCategory === "none") list = list.filter((p) => !p.category_id);
    else if (filterCategory !== "all") list = list.filter((p) => p.category_id === filterCategory);

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) => p.name.tr.toLowerCase().includes(q) || (p.name.en ?? "").toLowerCase().includes(q),
      );
    }
    return list;
  }, [products, filterCategory, query]);

  async function refresh() {
    const { data } = await supabase.from("products").select("*").order("sort_order", { ascending: true });
    setProducts((data as Product[]) ?? []);
  }

  async function toggleActive(p: Product) {
    if (locked) return;
    setError(null);
    const { error: err } = await supabase.from("products").update({ is_active: !p.is_active }).eq("id", p.id);
    if (err) {
      setError("Güncellenemedi: " + err.message);
      return;
    }
    refresh();
  }

  function editGuarded(p: Product) {
    if (locked) return;
    setEditingProduct(p);
  }

  async function remove(p: Product) {
    if (locked) return;
    if (!confirm(`"${p.name.tr}" ürününü silmek istediğinize emin misiniz?`)) return;
    setError(null);
    const { error: err } = await supabase.from("products").delete().eq("id", p.id);
    if (err) {
      setError("Silinemedi: " + err.message);
      return;
    }
    deleteMenuImage(supabase, p.image_url);
    refresh();
  }

  async function handleDrop(sourceIndex: number, dropIndex: number) {
    const insertAt = sourceIndex < dropIndex ? dropIndex - 1 : dropIndex;
    if (sourceIndex === insertAt) return;
    const reordered = [...filtered];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(insertAt, 0, moved);

    const reorderedWithSort = reordered.map((p, i) => ({ ...p, sort_order: i }));
    const reorderedIds = new Set(reorderedWithSort.map((p) => p.id));
    setProducts((prev) => [
      ...reorderedWithSort,
      ...prev.filter((p) => !reorderedIds.has(p.id)),
    ]);

    setReordering(true);
    try {
      const { error: rpcError } = await supabase.rpc("reorder_products", {
        ordered_ids: reorderedWithSort.map((p) => p.id),
      });
      if (rpcError) {
        setError("Sıralama kaydedilemedi: " + rpcError.message);
        await refresh();
      }
    } finally {
      setReordering(false);
    }
  }

  function startDrag(index: number) {
    if (!reorderEnabled) return;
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ürünler</h1>
          <p className="text-sm text-muted-foreground">Menü ürünlerinizi yönetin</p>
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
            onClick={() => !locked && setEditingProduct(null)}
            disabled={locked}
            title={locked ? "Eklemek için kilidi açın" : undefined}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> Yeni Ürün
          </button>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <div className="group relative mb-3">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ürün adına göre ara..."
          className="h-10 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm outline-none transition-all placeholder:text-muted-foreground focus:border-accent/50 focus:ring-2 focus:ring-accent/25"
        />
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setFilterCategory("all")} className={`chip ${filterCategory === "all" ? "chip-active" : ""}`}>
          Tümü
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilterCategory(c.id)}
            className={`chip ${filterCategory === c.id ? "chip-active" : ""}`}
          >
            {c.name.tr}
          </button>
        ))}
        <button onClick={() => setFilterCategory("none")} className={`chip ${filterCategory === "none" ? "chip-active" : ""}`}>
          Kategorisiz
        </button>
      </div>

      {reorderEnabled && filtered.length > 1 && (
        <p className="mb-2 text-xs text-muted-foreground">
          Sıralamayı değiştirmek için ürünleri sürükleyip bırakın.
        </p>
      )}

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">Bu filtrede ürün bulunamadı.</p>
      ) : (
        <div className={`flex flex-col gap-2 ${dragIndex !== null ? "select-none" : ""}`}>
          {filtered.map((p, index) => (
            <div key={p.id} className="flex flex-col gap-2">
              {dragIndex !== null && dragIndex !== index && overIndex === index && dropPosition === "before" && (
                <div className="h-1 rounded-full bg-accent shadow-[var(--shadow-glow)]" />
              )}
              <div
                ref={(el) => {
                  rowRefs.current[index] = el;
                }}
                className={`flex items-center gap-3 rounded-xl border bg-card p-3 transition-opacity ${!p.is_active ? "opacity-50" : ""} ${dragIndex === index ? "opacity-40" : ""} border-border`}
                style={{ touchAction: dragIndex !== null ? "none" : undefined }}
              >
              {reorderEnabled && (
                <span
                  onPointerDown={() => startDrag(index)}
                  className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
                >
                  <GripVertical size={17} />
                </span>
              )}
              {p.image_url ? (
                <Image src={p.image_url} alt="" width={48} height={48} draggable={false} className="size-12 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <UtensilsCrossed size={18} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.name.tr}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {p.category_id ? categoryMap.get(p.category_id)?.name.tr ?? "—" : "Kategorisiz"} · {p.price} ₺
                </p>
              </div>
              <button
                onClick={() => toggleActive(p)}
                disabled={locked}
                className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                title={locked ? "Değiştirmek için kilidi açın" : p.is_active ? "Gizle" : "Göster"}
              >
                {p.is_active ? <Eye size={17} /> : <EyeOff size={17} />}
              </button>
              <button
                onClick={() => editGuarded(p)}
                disabled={locked}
                className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                title={locked ? "Düzenlemek için kilidi açın" : undefined}
              >
                <Pencil size={17} />
              </button>
              <button
                onClick={() => remove(p)}
                disabled={locked}
                className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                title={locked ? "Silmek için kilidi açın" : undefined}
              >
                <Trash2 size={17} />
              </button>
              </div>
              {dragIndex !== null && dragIndex !== index && overIndex === index && dropPosition === "after" && (
                <div className="h-1 rounded-full bg-accent shadow-[var(--shadow-glow)]" />
              )}
            </div>
          ))}
        </div>
      )}

      {dragIndex !== null && ghostPos && filtered[dragIndex] && (
        <div
          className="pointer-events-none fixed z-50 flex w-64 items-center gap-3 rounded-xl border border-accent/50 bg-card p-3 opacity-90 shadow-[var(--shadow-glow)]"
          style={{ left: ghostPos.x + 16, top: ghostPos.y - 24 }}
        >
          {filtered[dragIndex].image_url ? (
            <Image
              src={filtered[dragIndex].image_url!}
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
          <p className="truncate text-sm font-medium">{filtered[dragIndex].name.tr}</p>
        </div>
      )}

      {editingProduct !== undefined && (
        <ProductForm
          product={editingProduct}
          categories={categories}
          allergens={allergens}
          tags={tags}
          onClose={() => setEditingProduct(undefined)}
          onSaved={() => {
            setEditingProduct(undefined);
            refresh();
          }}
        />
      )}
    </div>
  );
}
