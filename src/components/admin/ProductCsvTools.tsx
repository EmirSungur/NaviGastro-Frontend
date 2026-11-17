"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import * as productService from "@/services/productService";
import { useRestaurant } from "@/lib/restaurant-context";
import { useAdminLang, type AdminDictKey } from "@/lib/admin-i18n";
import { apiErrorText } from "@/lib/api-error-text";
import { planCsvImport, productsToCsv, type CsvPlan, type CsvReason } from "@/lib/product-csv";
import type { Category, Product } from "@/lib/types";

const REASON_KEYS: Record<CsvReason, AdminDictKey> = {
  columns: "csv_err_columns",
  unknown_id: "csv_err_unknown_id",
  name_required: "csv_err_name_required",
  price_invalid: "csv_err_price_invalid",
  discount_invalid: "csv_err_discount_invalid",
  category_unknown: "csv_err_category_unknown",
};

/** Ürünleri CSV (Excel'de açılır) olarak indirir; düzenlenmiş dosyayı önizleme ve onayla geri yükler. */
export default function ProductCsvTools({
  products,
  categories,
  disabled,
  onImported,
}: {
  products: Product[];
  categories: Category[];
  disabled: boolean;
  onImported: () => void;
}) {
  const restaurant = useRestaurant();
  const { t, tf } = useAdminLang();
  const fileRef = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<CsvPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function exportCsv() {
    const blob = new Blob([productsToCsv(products, categories)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `urunler-${restaurant.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setMessage(null);
    setPlan(planCsvImport(await file.text(), products, categories));
  }

  async function apply() {
    if (!plan) return;
    setBusy(true);
    const byId = new Map(products.map((p) => [p.id, p]));
    const maxSort = products.reduce((m, p) => Math.max(m, p.sortOrder), -1);
    let done = 0;
    let created = 0;
    const failures: string[] = [];
    for (const [i, row] of plan.rows.entries()) {
      try {
        const existing = row.id ? byId.get(row.id) : undefined;
        if (existing) {
          await productService.update(
            restaurant.slug,
            existing.id,
            productService.productToPayload(existing, {
              name: { ...existing.name, ...row.name },
              categoryIds: row.categoryIds,
              primaryCategoryId: row.categoryIds[0] ?? null,
              price: row.price,
              discountPrice: row.discountPrice,
              isSoldOut: row.isSoldOut ?? existing.isSoldOut,
              isActive: row.isActive ?? existing.isActive,
            }),
          );
        } else {
          await productService.create(restaurant.slug, {
            name: row.name,
            description: null,
            ingredients: null,
            price: row.price,
            discountPrice: row.discountPrice,
            isSoldOut: row.isSoldOut ?? false,
            categoryIds: row.categoryIds,
            primaryCategoryId: row.categoryIds[0] ?? null,
            tagIds: [],
            allergenIds: [],
            imageUrl: null,
            galleryUrls: [],
            calories: null,
            proteinG: null,
            carbsG: null,
            fatG: null,
            isActive: row.isActive ?? true,
            sortOrder: maxSort + 1 + i,
          });
          created++;
        }
        done++;
      } catch (err) {
        failures.push(`${row.line}: ${apiErrorText(err, t)}`);
      }
    }
    setBusy(false);
    setPlan(null);
    setMessage(
      failures.length
        ? `${tf("csv_done_partial", { done, failed: failures.length })} ${failures.slice(0, 3).join(" | ")}`
        : tf("csv_done", { done, created }),
    );
    onImported();
  }

  const button = "flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40";
  const updates = plan?.rows.filter((r) => r.id).length ?? 0;
  const creates = (plan?.rows.length ?? 0) - updates;

  return (
    <div className="mb-3">
      <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={onFile} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={exportCsv} className={button}>
          <Download size={15} /> {t("csv_export")}
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} disabled={disabled || busy} className={button} title={disabled ? t("unlock_to_edit") : undefined}>
          <Upload size={15} /> {t("csv_import")}
        </button>
        {message && <p className="text-xs text-muted-foreground">{message}</p>}
      </div>

      {plan && (
        <div className="mt-3 rounded-xl border border-border bg-card p-3 text-sm">
          <p className="font-semibold">{t("csv_preview_title")}</p>
          <p className="mt-1 text-muted-foreground">{tf("csv_preview_summary", { updates, creates, errors: plan.errors.length })}</p>
          {plan.errors.length > 0 && (
            <ul className="mt-2 max-h-32 list-disc overflow-y-auto pl-5 text-xs text-red-500">
              {plan.errors.map((er) => (
                <li key={er.line}>{tf("csv_row_error", { row: er.line, reason: t(REASON_KEYS[er.reason]) })}</li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={apply}
              disabled={busy || plan.rows.length === 0}
              className="rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-40"
            >
              {busy ? t("common_saving") : t("csv_apply")}
            </button>
            <button type="button" onClick={() => setPlan(null)} disabled={busy} className={button}>
              {t("csv_cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
