"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { useAdminLang } from "@/lib/admin-i18n";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  /** Doluysa onay düğmesi, kullanıcı bu metni aynen yazana kadar kapalı kalır (geri alınamaz işlemler için). */
  requireText?: string;
  /** Onaydan önce yapılabilecek ek işlem (ör. silmeden önce yedek indir). Pencere açık kalır. */
  secondaryAction?: { label: string; run: () => Promise<void> | void };
}

/**
 * Bir işlem yapılmadan önce onay ister. Kullanım:
 *   const [confirm, dialog] = useConfirm();
 *   if (!(await confirm({ title, message }))) return;
 *   ... return (<>{dialog} ...</>)
 */
export function useConfirm(): [(options: ConfirmOptions) => Promise<boolean>, ReactNode] {
  const { t } = useAdminLang();
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [typed, setTyped] = useState("");
  const [secondaryBusy, setSecondaryBusy] = useState(false);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((opts: ConfirmOptions) => {
    setTyped("");
    setSecondaryBusy(false);
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  function close(ok: boolean) {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  }

  async function runSecondary() {
    if (!options?.secondaryAction) return;
    setSecondaryBusy(true);
    try {
      await options.secondaryAction.run();
    } finally {
      setSecondaryBusy(false);
    }
  }

  const blocked = options?.requireText !== undefined && typed !== options.requireText;

  const dialog = options ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={options.title}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          // Altta bir yan panel açıksa Esc'yi o görmesin: yalnızca bu pencere kapansın.
          e.stopPropagation();
          close(false);
        }
      }}
    >
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-xl">
        <h2 className="text-base font-semibold">{options.title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{options.message}</p>
        {options.secondaryAction && (
          <button
            onClick={runSecondary}
            disabled={secondaryBusy}
            className="mt-3 w-full rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            {secondaryBusy ? t("sa_saving") : options.secondaryAction.label}
          </button>
        )}
        {options.requireText !== undefined && (
          <div className="mt-3 flex flex-col gap-1.5">
            <label htmlFor="confirm-text" className="text-xs text-muted-foreground">
              {t("sa_type_pre")} <span className="font-semibold text-foreground">{options.requireText}</span> {t("sa_type_post")}
            </label>
            <input
              id="confirm-text"
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            autoFocus={options.requireText === undefined}
            onClick={() => close(false)}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium"
          >
            {t("sa_cancel")}
          </button>
          <button
            disabled={blocked}
            onClick={() => close(true)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-40 ${
              options.danger ? "bg-red-600 text-white" : "accent-gradient text-accent-foreground"
            }`}
          >
            {options.confirmLabel ?? t("sa_confirm")}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return [confirm, dialog];
}
