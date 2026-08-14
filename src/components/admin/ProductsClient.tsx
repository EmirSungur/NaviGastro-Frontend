"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import * as productService from "@/services/productService";
import * as uploadService from "@/services/uploadService";
import { useRestaurant } from "@/lib/restaurant-context";
import type { Allergen, Category, Product, Tag } from "@/lib/types";
import { localizedName } from "@/lib/types";
import { Plus, Pencil, Trash2, Eye, EyeOff, UtensilsCrossed, GripVertical, Search, Lock, LockOpen } from "lucide-react";
import ProductForm from "./ProductForm";
import { discountPercent } from "@/lib/currency";
import { useAdminLang } from "@/lib/admin-i18n";
import { useEditLock } from "@/lib/edit-lock";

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
  const restaurant = useRestaurant();
  const { t, lang } = useAdminLang();
  const [products, setProducts] = useState(initialProducts);
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [dropPosition, setDropPosition] = useState<"before" | "after" | null>(null);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const [reordering, setReordering] = useState(false);
  const [query, setQuery] = useState("");
  const { locked, setLocked, showLockButton } = useEditLock();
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
    const data = await productService.list(restaurant.slug);
    setProducts(data);
  }

  async function toggleActive(p: Product) {
    if (locked) return;
    setError(null);
    try {
      // PUT tüm alanları koşulsuz yazar, bu yüzden sadece is_active değişse de ürünün tüm verisi gönderilmeli.
      await productService.update(restaurant.slug, p.id, {
        name: p.name,
        description: p.description,
        ingredients: p.ingredients,
        price: p.price,
        discount_price: p.discount_price,
        category_id: p.category_id,
        tag_ids: p.tag_ids,
        allergen_ids: p.allergen_ids,
        image_url: p.image_url,
        gallery_urls: p.gallery_urls,
        calories: p.calories,
        protein_g: p.protein_g,
        carbs_g: p.carbs_g,
        fat_g: p.fat_g,
        is_active: !p.is_active,
      });
    } catch (err) {
      setError(t("error_update_failed") + ": " + (err instanceof Error ? err.message : String(err)));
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
    if (!confirm(`"${localizedName(p, lang)}" ${t("products_delete_confirm_suffix")}`)) return;
    setError(null);
    try {
      await productService.remove(restaurant.slug, p.id);
    } catch (err) {
      setError(t("error_delete_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      return;
    }
    uploadService.remove(restaurant.slug, p.image_url);
    p.gallery_urls.forEach((url) => uploadService.remove(restaurant.slug, url));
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
      await productService.reorder(
        restaurant.slug,
        reorderedWithSort.map((p) => p.id),
      );
    } catch (err) {
      setError(t("error_reorder_failed") + ": " + (err instanceof Error ? err.message : String(err)));
      await refresh();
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
          <h1 className="text-2xl font-bold tracking-tight">{t("products_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("products_subtitle")}</p>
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
            onClick={() => !locked && setEditingProduct(null)}
            disabled={locked}
            title={locked ? t("unlock_to_add") : undefined}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> {t("products_new")}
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
          placeholder={t("products_search_placeholder")}
          className="h-10 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm outline-none transition-all placeholder:text-muted-foreground focus:border-accent/50 focus:ring-2 focus:ring-accent/25"
        />
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setFilterCategory("all")} className={`chip ${filterCategory === "all" ? "chip-active" : ""}`}>
          {t("common_all")}
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilterCategory(c.id)}
            className={`chip ${filterCategory === c.id ? "chip-active" : ""}`}
          >
            {localizedName(c, lang)}
          </button>
        ))}
        <button onClick={() => setFilterCategory("none")} className={`chip ${filterCategory === "none" ? "chip-active" : ""}`}>
          {t("common_uncategorized")}
        </button>
      </div>

      {reorderEnabled && filtered.length > 1 && (
        <p className="mb-2 text-xs text-muted-foreground">{t("products_reorder_hint")}</p>
      )}

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t("products_no_results_filtered")}</p>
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
                <div className="flex items-center gap-1.5">
                  <p className="truncate font-medium">{localizedName(p, lang)}</p>
                  {p.discount_price != null && p.discount_price < p.price && (
                    <span className="shrink-0 rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-500">
                      -%{discountPercent(p.price, p.discount_price)}
                    </span>
                  )}
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {p.category_id
                    ? (categoryMap.get(p.category_id) && localizedName(categoryMap.get(p.category_id)!, lang)) ?? "—"
                    : t("common_uncategorized")}{" "}
                  ·{" "}
                  {p.discount_price != null && p.discount_price < p.price ? (
                    <>
                      <span className="price-was">{p.price} ₺</span>{" "}
                      <span className="font-semibold text-accent">{p.discount_price} ₺</span>
                    </>
                  ) : (
                    <>{p.price} ₺</>
                  )}
                </p>
              </div>
              <button
                onClick={() => toggleActive(p)}
                disabled={locked}
                className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                title={locked ? t("unlock_to_toggle") : p.is_active ? t("products_hide") : t("products_show")}
              >
                {p.is_active ? <Eye size={17} /> : <EyeOff size={17} />}
              </button>
              <button
                onClick={() => editGuarded(p)}
                disabled={locked}
                className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                title={locked ? t("unlock_to_edit") : undefined}
              >
                <Pencil size={17} />
              </button>
              <button
                onClick={() => remove(p)}
                disabled={locked}
                className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                title={locked ? t("unlock_to_delete") : undefined}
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
          <p className="truncate text-sm font-medium">{localizedName(filtered[dragIndex], lang)}</p>
        </div>
      )}

      {editingProduct !== undefined && (
        <ProductForm
          product={editingProduct}
          categories={categories}
          allergens={allergens}
          tags={tags}
          allProducts={products}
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
