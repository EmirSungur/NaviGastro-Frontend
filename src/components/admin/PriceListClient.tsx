"use client";

import { useCallback, useMemo, useState } from "react";
import * as productService from "@/services/productService";
import { useRestaurant } from "@/lib/restaurant-context";
import type { Category, Product } from "@/lib/types";
import { localizedName } from "@/lib/types";
import { Search, Lock, LockOpen, Save, CircleAlert } from "lucide-react";
import { useAdminLang } from "@/lib/admin-i18n";
import { useEditLock } from "@/lib/edit-lock";

type RowInput = { price: string; discount: string };

const UNCATEGORIZED_ID = "__uncategorized__";
const UNCATEGORIZED_NAME = { tr: "Kategorisiz", en: "Uncategorized", ru: "Без категории", de: "Unkategorisiert" };

function toInputs(p: Product): RowInput {
  return { price: String(p.price), discount: p.discountPrice != null ? String(p.discountPrice) : "" };
}

export default function PriceListClient({
  initialProducts,
  categories,
}: {
  initialProducts: Product[];
  categories: Category[];
}) {
  const restaurant = useRestaurant();
  const { t, lang } = useAdminLang();
  const { locked, setLocked, showLockButton } = useEditLock();

  const [products, setProducts] = useState(initialProducts);
  const [inputs, setInputs] = useState<Record<string, RowInput>>(() =>
    Object.fromEntries(initialProducts.map((p) => [p.id, toInputs(p)])),
  );
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.tr.toLowerCase().includes(q) || (p.name.en ?? "").toLowerCase().includes(q),
    );
  }, [products, query]);

  // Menüdeki sırayla aynı: önce kategoriler kendi sortOrder'ına göre, içindeki ürünler de
  // kendi sortOrder'ına göre — products/categories API'den zaten bu sırayla geliyor.
  const groups = useMemo(() => {
    const byCategory = new Map<string, Product[]>();
    for (const c of categories) byCategory.set(c.id, []);
    byCategory.set(UNCATEGORIZED_ID, []);
    for (const p of filtered) {
      const key = p.categoryId ?? UNCATEGORIZED_ID;
      if (!byCategory.has(key)) byCategory.set(key, []);
      byCategory.get(key)!.push(p);
    }
    const result: { id: string; name: Category["name"]; products: Product[] }[] = [
      ...categories.map((c) => ({ id: c.id, name: c.name, products: byCategory.get(c.id) ?? [] })),
      { id: UNCATEGORIZED_ID, name: UNCATEGORIZED_NAME, products: byCategory.get(UNCATEGORIZED_ID) ?? [] },
    ];
    return result.filter((g) => g.products.length > 0);
  }, [categories, filtered]);

  const isDirty = useCallback((p: Product): boolean => {
    const row = inputs[p.id];
    if (!row) return false;
    const priceDirty = row.price.trim() !== String(p.price);
    const originalDiscount = p.discountPrice != null ? String(p.discountPrice) : "";
    const discountDirty = row.discount.trim() !== originalDiscount;
    return priceDirty || discountDirty;
  }, [inputs]);

  const dirtyProducts = useMemo(() => products.filter(isDirty), [products, isDirty]);

  function updateRow(id: string, field: keyof RowInput, value: string) {
    setInputs((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
    setRowErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setMessage(null);
  }

  async function handleSave() {
    if (locked || saving || dirtyProducts.length === 0) return;
    setSaving(true);
    setMessage(null);

    const errors: Record<string, string> = {};
    const toSave: { product: Product; price: number; discount: number | null }[] = [];

    for (const p of dirtyProducts) {
      const row = inputs[p.id];
      const price = parseFloat(row.price.replace(",", "."));
      const discount = row.discount.trim() ? parseFloat(row.discount.replace(",", ".")) : null;
      if (!row.price.trim() || Number.isNaN(price) || price <= 0) {
        errors[p.id] = t("error_name_price_required");
        continue;
      }
      if (discount != null && (Number.isNaN(discount) || discount >= price)) {
        errors[p.id] = t("error_discount_too_high");
        continue;
      }
      toSave.push({ product: p, price, discount });
    }

    const results = await Promise.allSettled(
      toSave.map(({ product: p, price, discount }) =>
        productService.update(restaurant.slug, p.id, {
          name: p.name,
          description: p.description,
          ingredients: p.ingredients,
          price,
          discountPrice: discount,
          categoryId: p.categoryId,
          tagIds: p.tagIds,
          allergenIds: p.allergenIds,
          imageUrl: p.imageUrl,
          galleryUrls: p.galleryUrls,
          calories: p.calories,
          proteinG: p.proteinG,
          carbsG: p.carbsG,
          fatG: p.fatG,
          isActive: p.isActive,
          sortOrder: p.sortOrder,
        }),
      ),
    );

    const updated: Product[] = [];
    results.forEach((res, i) => {
      const { product: p } = toSave[i];
      if (res.status === "fulfilled") {
        updated.push(res.value);
      } else {
        errors[p.id] = t("error_update_failed");
      }
    });

    if (updated.length > 0) {
      setProducts((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        for (const p of updated) map.set(p.id, p);
        return prev.map((p) => map.get(p.id) ?? p);
      });
      setInputs((prev) => {
        const next = { ...prev };
        for (const p of updated) next[p.id] = toInputs(p);
        return next;
      });
    }

    setRowErrors(errors);
    setSaving(false);
    if (Object.keys(errors).length > 0) {
      setMessage(t("price_list_save_partial_error"));
    } else if (updated.length > 0) {
      setMessage(t("price_list_save_success"));
    }
  }

  return (
    <div>
      <div className="sticky top-[68px] z-20 -mx-4 mb-6 flex flex-wrap items-center justify-between gap-3 bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:-mx-8 md:top-0 md:px-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("price_list_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("price_list_hint")}</p>
        </div>
        <div className="flex items-center gap-2">
          {dirtyProducts.length > 0 && (
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {t("price_list_unsaved_count").replace("{count}", String(dirtyProducts.length))}
            </span>
          )}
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
            onClick={handleSave}
            disabled={locked || saving || dirtyProducts.length === 0}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save size={15} /> {saving ? t("price_list_saving") : t("price_list_save_changes")}
          </button>
        </div>
      </div>

      <div className="group relative mb-4">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-accent"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("price_list_search_placeholder")}
          className="h-10 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm outline-none transition-all placeholder:text-muted-foreground focus:border-accent/50 focus:ring-2 focus:ring-accent/25"
        />
      </div>

      {products.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t("price_list_empty")}</p>
      ) : groups.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t("price_list_no_results")}</p>
      ) : (
        <>
          <div className="flex flex-col gap-7">
            {groups.map((g) => (
              <div key={g.id} className="flex flex-col gap-2">
                <h2 className="mb-1 flex items-center gap-2 px-1 text-lg font-bold tracking-tight">
                  <span className="h-5 w-1 shrink-0 rounded-full accent-gradient" />
                  {localizedName(g, lang)}
                </h2>
                <div className="flex gap-x-2 px-3 text-xs font-medium text-muted-foreground">
                  <span className="min-w-[140px] flex-1">{t("price_list_col_name")}</span>
                  <span className="w-16">{t("price_list_col_price")}</span>
                  <span className="w-16">{t("price_list_col_discount")}</span>
                </div>
                {g.products.map((p) => {
                  const row = inputs[p.id];
                  const dirty = isDirty(p);
                  const rowError = rowErrors[p.id];
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl border bg-card p-3 ${
                        dirty ? "border-accent/50" : "border-border"
                      }`}
                    >
                      <p className="min-w-[140px] flex-1 font-medium">{localizedName(p, lang)}</p>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={row?.price ?? ""}
                        disabled={locked}
                        onChange={(e) => updateRow(p.id, "price", e.target.value)}
                        className="h-9 w-16 rounded-lg border border-border bg-background px-1.5 text-sm outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
                      />
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        placeholder="---"
                        value={row?.discount ?? ""}
                        disabled={locked}
                        onChange={(e) => updateRow(p.id, "discount", e.target.value)}
                        className="h-9 w-16 rounded-lg border border-border bg-background px-1.5 text-sm outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
                      />
                      {rowError && (
                        <p className="flex basis-full items-center gap-1 text-xs text-red-500">
                          <CircleAlert size={13} /> {rowError}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}

      {message && <p className="mt-3 text-sm text-muted-foreground">{message}</p>}
    </div>
  );
}
