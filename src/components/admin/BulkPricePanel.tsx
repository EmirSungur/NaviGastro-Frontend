"use client";

import { useState } from "react";
import { Clock, Percent, Trash2 } from "lucide-react";
import { useAdminLang } from "@/lib/admin-i18n";
import { adjustPrice } from "@/lib/price-adjust";

/** Fiyat listesindeki bir satırın düzenlenen değerleri (hepsi metin; boşsa yok). */
export type PriceInput = {
  price: string;
  discount: string;
  timedPrice: string;
  timedStart: string;
  timedEnd: string;
};

type Tab = "price" | "happy";

/**
 * Seçili ürünlere toplu işlem: yüzde ile zam/indirim ve happy hour (belirli saatlerde indirimli fiyat).
 * Yalnızca taslak hazırlar: değişiklikler "Kaydet" ile onaylanana kadar kaydedilmez.
 */
export default function BulkPricePanel({
  selectedIds,
  inputs,
  onApply,
  onSelectAll,
  onClearSelection,
  disabled,
}: {
  selectedIds: Set<string>;
  inputs: Record<string, PriceInput>;
  onApply: (next: Record<string, PriceInput>) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  disabled: boolean;
}) {
  const { t, tf } = useAdminLang();
  const [tab, setTab] = useState<Tab>("price");
  const [percent, setPercent] = useState("");
  const [hhPercent, setHhPercent] = useState("");
  const [hhStart, setHhStart] = useState("");
  const [hhEnd, setHhEnd] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const none = selectedIds.size === 0;
  const number = (text: string) => parseFloat(text.replace(",", "."));
  const hasHappyHour = (row: PriceInput) => !!(row.timedPrice || row.timedStart || row.timedEnd);
  const happyCount = Object.values(inputs).filter(hasHappyHour).length;

  function applyPercent() {
    const value = number(percent);
    if (!Number.isFinite(value) || value === 0 || value <= -100 || value > 500) {
      setMessage(t("bulk_invalid_percent"));
      return;
    }
    const next = { ...inputs };
    let count = 0;
    for (const id of selectedIds) {
      const row = inputs[id];
      const price = number(row?.price ?? "");
      if (!Number.isFinite(price)) continue;
      const discount = number(row.discount);
      next[id] = {
        ...row,
        price: String(adjustPrice(price, value)),
        discount: Number.isFinite(discount) ? String(adjustPrice(discount, value)) : "",
      };
      count++;
    }
    onApply(next);
    setMessage(tf("bulk_applied", { count }));
  }

  function applyHappyHour() {
    const value = number(hhPercent);
    if (!Number.isFinite(value) || value <= 0 || value >= 100 || !hhStart || !hhEnd || hhStart === hhEnd) {
      setMessage(t("bulk_hh_invalid"));
      return;
    }
    const next = { ...inputs };
    let count = 0;
    for (const id of selectedIds) {
      const row = inputs[id];
      const price = number(row?.price ?? "");
      if (!Number.isFinite(price)) continue;
      next[id] = { ...row, timedPrice: String(adjustPrice(price, -value)), timedStart: hhStart, timedEnd: hhEnd };
      count++;
    }
    onApply(next);
    setMessage(tf("bulk_hh_applied", { count }));
  }

  /** Verilen kimlikler için happy hour'u kaldırır (taslak). */
  function removeHappyHour(ids: Iterable<string>) {
    const next = { ...inputs };
    let count = 0;
    for (const id of ids) {
      if (!hasHappyHour(inputs[id])) continue;
      next[id] = { ...inputs[id], timedPrice: "", timedStart: "", timedEnd: "" };
      count++;
    }
    onApply(next);
    setMessage(tf("bulk_hh_removed", { count }));
  }

  const field = "h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/25 disabled:opacity-50";
  const link = "text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline";
  const danger = "flex h-9 items-center gap-1.5 rounded-lg border border-red-500/40 px-3 text-sm font-medium text-red-500 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40";
  const primary = "h-10 rounded-lg accent-gradient px-4 text-sm font-semibold text-accent-foreground disabled:cursor-not-allowed disabled:opacity-40";
  const tabClass = (active: boolean) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      active ? "bg-accent/15 text-accent" : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <div className="mb-4 rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1" role="tablist" aria-label={t("bulk_title")}>
          <button type="button" role="tab" aria-selected={tab === "price"} onClick={() => { setTab("price"); setMessage(null); }} className={tabClass(tab === "price")}>
            <Percent size={15} /> {t("bulk_tab_price")}
          </button>
          <button type="button" role="tab" aria-selected={tab === "happy"} onClick={() => { setTab("happy"); setMessage(null); }} className={tabClass(tab === "happy")}>
            <Clock size={15} /> {t("bulk_tab_hh")}
            {happyCount > 0 && <span className="rounded-full bg-accent/20 px-1.5 text-xs">{happyCount}</span>}
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm ${none ? "text-muted-foreground" : "font-medium text-accent"}`}>{tf("bulk_selected", { count: selectedIds.size })}</span>
          <button type="button" onClick={onSelectAll} disabled={disabled} className={link}>
            {t("bulk_select_all")}
          </button>
          <button type="button" onClick={onClearSelection} disabled={disabled || none} className={link}>
            {t("bulk_select_none")}
          </button>
        </div>
      </div>

      {/* İki sekme aynı iskeleti kullanır: üstte alanlar + ana düğme, altta çizgiyle ayrılmış alt bölüm */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {tab === "price" ? (
            <PercentBox value={percent} onChange={setPercent} placeholder="+10 veya -5" label={t("bulk_percent")} disabled={disabled} className={field} />
          ) : (
            <>
              <PercentBox value={hhPercent} onChange={setHhPercent} placeholder="20" label={t("bulk_hh_percent")} disabled={disabled} className={field} />
              <span className="text-sm text-muted-foreground">{t("bulk_hh_percent_suffix")}</span>
              <input type="time" value={hhStart} disabled={disabled} aria-label={t("product_timed_start")} onChange={(e) => setHhStart(e.target.value)} className={field} />
              <span className="text-muted-foreground">→</span>
              <input type="time" value={hhEnd} disabled={disabled} aria-label={t("product_timed_end")} onChange={(e) => setHhEnd(e.target.value)} className={field} />
            </>
          )}
          {tab === "price" ? (
            <button type="button" onClick={applyPercent} disabled={disabled || none || percent.trim() === ""} className={`${primary} ml-auto`}>
              {t("bulk_apply")}
            </button>
          ) : (
            <button type="button" onClick={applyHappyHour} disabled={disabled || none} className={`${primary} ml-auto`}>
              {t("bulk_hh_apply")}
            </button>
          )}
        </div>

        <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          {tab === "price" ? (
            <span className="text-sm text-muted-foreground">{t("bulk_price_note")}</span>
          ) : (
            <>
              <span className="text-sm text-muted-foreground">{tf("bulk_hh_count", { count: happyCount })}</span>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => removeHappyHour(selectedIds)} disabled={disabled || none} className={danger}>
                  <Trash2 size={14} /> {t("bulk_hh_remove")}
                </button>
                <button type="button" onClick={() => removeHappyHour(Object.keys(inputs))} disabled={disabled || happyCount === 0} className={danger}>
                  <Trash2 size={14} /> {t("bulk_hh_remove_all")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">{message ?? t("bulk_hint")}</p>
    </div>
  );
}

/** Sağ köşesinde "%" işareti olan yüzde kutusu. */
function PercentBox({
  value,
  onChange,
  placeholder,
  label,
  disabled,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
  disabled: boolean;
  className: string;
}) {
  return (
    <div className="relative">
      <input
        value={value}
        disabled={disabled}
        inputMode="decimal"
        placeholder={placeholder}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        className={`${className} w-36 pr-8`}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
    </div>
  );
}
