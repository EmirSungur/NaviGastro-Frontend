"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Pencil,
  Plus,
  Power,
  Search,
  Store,
  Trash2,
  UserRound,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import * as superAdminService from "@/services/superAdminService";
import type { SuperAdminRestaurantDto, UserRefDto } from "@/services/backendTypes";
import { apiErrorText } from "@/lib/api-error-text";
import { useAdminLang } from "@/lib/admin-i18n";
import { useConfirm } from "./ConfirmDialog";

interface FormState {
  name: string;
  slug: string;
}

const EMPTY_FORM: FormState = { name: "", slug: "" };

const inputClass =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2";

/** Müşteri menüsünün tam adresi; QR token varsa ?t= ile birlikte. */
function menuUrl(r: SuperAdminRestaurantDto): string {
  const path = `/menu/${r.slug}${r.qrToken ? `?t=${encodeURIComponent(r.qrToken)}` : ""}`;
  return typeof window === "undefined" ? path : `${window.location.origin}${path}`;
}

export default function RestaurantsSection({
  restaurants,
  userOptions,
  onChanged,
}: {
  restaurants: SuperAdminRestaurantDto[];
  userOptions: UserRefDto[];
  onChanged: () => Promise<void>;
}) {
  const { t, tf } = useAdminLang();
  const errorText = (err: unknown) => apiErrorText(err, t);
  const [confirm, dialog] = useConfirm();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<SuperAdminRestaurantDto | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Yönetici atama paneli
  const [assigning, setAssigning] = useState<SuperAdminRestaurantDto | null>(null);
  const [selectedAdmins, setSelectedAdmins] = useState<string[]>([]);
  const [adminQuery, setAdminQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = q
    ? restaurants.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.slug.toLowerCase().includes(q) ||
          r.admins.some((a) => a.email.toLowerCase().includes(q) || (a.username ?? "").toLowerCase().includes(q)),
      )
    : restaurants;

  function closeForms() {
    setAdding(false);
    setEditing(null);
    setAssigning(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  function startAdd() {
    closeForms();
    setAdding(true);
  }

  function startEdit(r: SuperAdminRestaurantDto) {
    closeForms();
    setEditing(r);
    setForm({ name: r.name, slug: r.slug });
  }

  function startAssign(r: SuperAdminRestaurantDto) {
    closeForms();
    setAssigning(r);
    setSelectedAdmins(r.admins.map((a) => a.id));
    setAdminQuery("");
  }

  async function save() {
    const name = form.name.trim();
    const slug = form.slug.trim().toLowerCase();
    if (!name) {
      setError(t("sa_rest_name_required"));
      return;
    }

    const slugChanged = editing !== null && slug !== "" && slug !== editing.slug;
    const ok = await confirm({
      title: editing ? t("sa_rest_update_title") : t("sa_rest_add_title"),
      message: slugChanged
        ? tf("sa_rest_slug_change_msg", { old: editing!.slug, new: slug })
        : editing
          ? tf("sa_rest_update_msg", { name: editing.name })
          : tf("sa_rest_add_msg", { name }),
      confirmLabel: editing ? t("sa_update") : t("sa_add"),
      danger: slugChanged,
    });
    if (!ok) return;

    setBusy(true);
    setError(null);
    try {
      const payload = { name, slug: slug || null };
      if (editing) await superAdminService.updateRestaurant(editing.id, payload);
      else await superAdminService.createRestaurant(payload);
      await onChanged();
    } catch (err) {
      setBusy(false);
      setError(errorText(err));
      return;
    }
    setBusy(false);
    closeForms();
  }

  async function saveAdmins() {
    if (!assigning) return;
    const ok = await confirm({
      title: t("sa_admins_update_title"),
      message: tf("sa_admins_update_msg", { name: assigning.name, count: selectedAdmins.length }),
      confirmLabel: t("sa_save"),
    });
    if (!ok) return;
    setBusy(true);
    setError(null);
    try {
      await superAdminService.setRestaurantAdmins(assigning.id, selectedAdmins);
      await onChanged();
    } catch (err) {
      setBusy(false);
      setError(errorText(err));
      return;
    }
    setBusy(false);
    closeForms();
  }

  async function toggleActive(r: SuperAdminRestaurantDto) {
    const disabling = r.active;
    const ok = await confirm({
      title: disabling ? t("sa_rest_deactivate_title") : t("sa_rest_activate_title"),
      message: disabling
        ? tf("sa_rest_deactivate_msg", { name: r.name })
        : tf("sa_rest_activate_msg", { name: r.name }),
      confirmLabel: disabling ? t("sa_deactivate") : t("sa_activate"),
      danger: disabling,
    });
    if (!ok) return;
    setListError(null);
    try {
      await superAdminService.setRestaurantActive(r.id, !r.active);
      await onChanged();
    } catch (err) {
      setListError(errorText(err));
    }
  }

  async function remove(r: SuperAdminRestaurantDto) {
    const ok = await confirm({
      title: t("sa_rest_delete_title"),
      message: tf("sa_rest_delete_msg", { name: r.name, products: r.productCount }),
      confirmLabel: t("sa_delete_forever"),
      danger: true,
      requireText: r.slug,
    });
    if (!ok) return;
    setListError(null);
    try {
      await superAdminService.removeRestaurant(r.id, r.slug);
      await onChanged();
    } catch (err) {
      setListError(errorText(err));
    }
  }

  async function copyLink(r: SuperAdminRestaurantDto) {
    try {
      await navigator.clipboard.writeText(menuUrl(r));
      setCopiedId(r.id);
      setTimeout(() => setCopiedId((id) => (id === r.id ? null : id)), 1500);
    } catch {
      setListError(t("sa_copy_failed"));
    }
  }

  function toggleAdmin(id: string) {
    setSelectedAdmins((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  const formOpen = adding || editing !== null;
  const aq = adminQuery.trim().toLowerCase();
  const adminChoices = aq
    ? userOptions.filter((u) => u.email.toLowerCase().includes(aq) || (u.username ?? "").toLowerCase().includes(aq))
    : userOptions;

  return (
    <section>
      {dialog}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight">{t("sa_restaurants")}</h2>
          <p className="text-xs text-muted-foreground">
            {t("sa_restaurants_desc")}
          </p>
        </div>
        <button
          onClick={startAdd}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          <Plus size={16} /> {t("sa_new_restaurant")}
        </button>
      </div>

      {listError && <p className="mb-3 text-sm text-red-600">{listError}</p>}

      {formOpen && (
        <div className="mb-4 flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">{editing ? t("sa_rest_form_edit") : t("sa_rest_form_new")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rest-name" className="text-xs font-medium text-muted-foreground">
                {t("sa_label_rest_name")}
              </label>
              <input
                id="rest-name"
                autoFocus
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Lezzet Sofrası"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rest-slug" className="text-xs font-medium text-muted-foreground">
                {t("sa_label_slug")}
              </label>
              <input
                id="rest-slug"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder={editing ? undefined : t("sa_slug_placeholder")}
                className={inputClass}
              />
              <p className="text-xs text-muted-foreground">{t("sa_slug_hint")}</p>
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              disabled={busy || !form.name.trim()}
              onClick={save}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {busy ? t("sa_saving") : t("sa_save")}
            </button>
            <button onClick={closeForms} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              {t("sa_cancel")}
            </button>
          </div>
        </div>
      )}

      {assigning && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">{tf("sa_admins_heading", { name: assigning.name })}</p>
          <p className="text-xs text-muted-foreground">
            {t("sa_admins_hint")}
          </p>
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={adminQuery}
              onChange={(e) => setAdminQuery(e.target.value)}
              placeholder={t("sa_admin_search_placeholder")}
              aria-label={t("sa_admin_search_label")}
              className={`${inputClass} pl-9`}
            />
          </div>
          <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
            {adminChoices.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">{t("sa_no_user_found")}</p>
            ) : (
              adminChoices.map((u) => (
                <label
                  key={u.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={selectedAdmins.includes(u.id)}
                    onChange={() => toggleAdmin(u.id)}
                    className="size-4 accent-[var(--accent,#10b981)]"
                  />
                  <span className="truncate">{u.email}</span>
                  {u.username && <span className="text-muted-foreground">@{u.username}</span>}
                  {!u.active && <span className="text-xs text-muted-foreground">{t("sa_user_disabled_paren")}</span>}
                </label>
              ))
            )}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={saveAdmins}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {busy ? "Kaydediliyor..." : `Kaydet (${selectedAdmins.length})`}
            </button>
            <button onClick={closeForms} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              {t("sa_cancel")}
            </button>
          </div>
        </div>
      )}

      <div className="relative mb-3">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("sa_search_rest_placeholder")}
          aria-label={t("sa_search_rest_label")}
          className={`${inputClass} pl-9`}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          {restaurants.length === 0 ? t("sa_no_restaurants") : t("sa_no_match_restaurants")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((r) => (
            <div
              key={r.id}
              className={`flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 ${
                r.active ? "" : "opacity-70"
              }`}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Store size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate font-medium">{r.name}</p>
                  {!r.active && (
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {t("sa_inactive_badge")}
                    </span>
                  )}
                </div>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-muted-foreground">
                  <span>/{r.slug}</span>
                  <span className="flex items-center gap-1" title={t("sa_admin_count_title")}>
                    <UserRound size={13} /> {r.adminCount}
                  </span>
                  <span className="flex items-center gap-1" title={t("sa_product_count_title")}>
                    <UtensilsCrossed size={13} /> {r.productCount}
                  </span>
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {r.admins.length > 0
                    ? tf("sa_admins_line", { list: r.admins.map((a) => a.username ?? a.email).join(", ") })
                    : t("sa_no_admins")}
                </p>
              </div>

              <button
                onClick={() => startAssign(r)}
                className="text-muted-foreground hover:text-foreground"
                title={t("sa_edit_admins")}
                aria-label={tf("sa_edit_admins_label", { name: r.name })}
              >
                <Users size={17} />
              </button>
              <button
                onClick={() => copyLink(r)}
                className="text-muted-foreground hover:text-foreground"
                title={t("sa_copy_link")}
                aria-label={tf("sa_copy_link_label", { name: r.name })}
              >
                {copiedId === r.id ? <Check size={17} /> : <Copy size={17} />}
              </button>
              <a
                href={menuUrl(r)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground"
                title={t("sa_open_menu")}
                aria-label={tf("sa_open_menu_label", { name: r.name })}
              >
                <Globe size={17} />
              </a>
              <button
                onClick={() => startEdit(r)}
                className="text-muted-foreground hover:text-foreground"
                title={t("sa_edit")}
                aria-label={tf("sa_edit_rest_label", { name: r.name })}
              >
                <Pencil size={17} />
              </button>
              <button
                onClick={() => toggleActive(r)}
                className={r.active ? "text-muted-foreground hover:text-foreground" : "text-accent"}
                title={r.active ? t("sa_deactivate") : t("sa_activate")}
                aria-label={tf(r.active ? "sa_deactivate_rest_label" : "sa_activate_rest_label", { name: r.name })}
              >
                <Power size={17} />
              </button>
              <Link
                href={`/admin/${r.slug}`}
                className="text-muted-foreground hover:text-foreground"
                title={t("sa_open_panel")}
                aria-label={tf("sa_open_panel_label", { name: r.name })}
              >
                <ExternalLink size={16} />
              </Link>
              <button
                onClick={() => remove(r)}
                className="text-red-600"
                title={t("sa_delete_forever")}
                aria-label={tf("sa_delete_rest_label", { name: r.name })}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
