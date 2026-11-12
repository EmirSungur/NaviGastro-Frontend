"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Download,
  ExternalLink,
  Globe,
  Pencil,
  Plus,
  Power,
  Search,
  Store,
  Trash2,
  TriangleAlert,
  UserRound,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import * as superAdminService from "@/services/superAdminService";
import type { SuperAdminRestaurantDto, UserRefDto } from "@/services/backendTypes";
import { apiErrorText } from "@/lib/api-error-text";
import { useAdminLang } from "@/lib/admin-i18n";
import { pickSaveTarget } from "@/lib/save-file";
import { useConfirm } from "./ConfirmDialog";
import Drawer from "./Drawer";
import { FieldError, fieldErrorsFor, inputClass } from "./FormParts";
import RowMenu from "./RowMenu";
import { useToast } from "./Toast";
import type { RestaurantFilter } from "./panelUrl";

/** Müşteri menüsünün tam adresi; QR token varsa ?t= ile birlikte. */
function menuUrl(r: SuperAdminRestaurantDto): string {
  const path = `/${r.slug}/menu${r.qrToken ? `?t=${encodeURIComponent(r.qrToken)}` : ""}`;
  return typeof window === "undefined" ? path : `${window.location.origin}${path}`;
}

/** Yedek dosyası adı: adres + yerel tarih. */
function backupName(r: SuperAdminRestaurantDto): string {
  return `${r.slug}-yedek-${new Date().toLocaleDateString("sv-SE")}.zip`;
}

type RestFieldKey = "name" | "slug";

/** Restoran ekleme/düzenleme formu (yan panelin içinde). */
function RestaurantForm({
  editing,
  onClose,
  onSaved,
}: {
  editing: SuperAdminRestaurantDto | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t, tf } = useAdminLang();
  const toast = useToast();
  const [confirm, dialog] = useConfirm();
  const [form, setForm] = useState({ name: editing?.name ?? "", slug: editing?.slug ?? "" });
  const [errors, setErrors] = useState<Partial<Record<RestFieldKey | "general", string>>>({});
  const [busy, setBusy] = useState(false);

  async function save() {
    const name = form.name.trim();
    const slug = form.slug.trim().toLowerCase();
    if (!name) {
      setErrors({ name: t("sa_rest_name_required") });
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
    setErrors({});
    try {
      const payload = { name, slug: slug || null };
      if (editing) await superAdminService.updateRestaurant(editing.id, payload);
      else await superAdminService.createRestaurant(payload);
      toast.success(tf(editing ? "sa_toast_rest_updated" : "sa_toast_rest_created", { name }));
      await onSaved();
      onClose();
    } catch (err) {
      setErrors(fieldErrorsFor<RestFieldKey>(err, t, { SLUG_TAKEN: "slug", SLUG_INVALID: "slug", SLUG_RESERVED: "slug" }));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {dialog}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="rest-name" className="text-xs font-medium text-muted-foreground">
          {t("sa_label_rest_name")}
        </label>
        <input
          id="rest-name"
          autoFocus
          value={form.name}
          onChange={(e) => {
            setForm((f) => ({ ...f, name: e.target.value }));
            setErrors((er) => ({ ...er, name: undefined }));
          }}
          onBlur={() => {
            const name = form.name.trim();
            if (editing || !name || form.slug) return;
            superAdminService
              .suggestSlug(name)
              .then((slug) => setForm((f) => (f.slug ? f : { ...f, slug })))
              .catch(() => {});
          }}
          className={inputClass}
        />
        <FieldError message={errors.name} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="rest-slug" className="text-xs font-medium text-muted-foreground">
          {t("sa_label_slug")}
        </label>
        <input
          id="rest-slug"
          value={form.slug}
          onChange={(e) => {
            setForm((f) => ({ ...f, slug: e.target.value }));
            setErrors((er) => ({ ...er, slug: undefined }));
          }}
          placeholder={editing ? undefined : t("sa_slug_placeholder")}
          className={inputClass}
        />
        <p className="text-xs text-muted-foreground">{t("sa_slug_hint")}</p>
        <FieldError message={errors.slug} />
      </div>
      <FieldError message={errors.general} />
      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={save}
          className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {busy ? t("sa_saving") : t("sa_save")}
        </button>
        <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
          {t("sa_cancel")}
        </button>
      </div>
    </div>
  );
}

/** Restoranın yöneticilerini seçme (yan panelin içinde): aranabilir, çoklu seçim. */
function AdminsForm({
  restaurant,
  userOptions,
  onClose,
  onSaved,
}: {
  restaurant: SuperAdminRestaurantDto;
  userOptions: UserRefDto[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t, tf } = useAdminLang();
  const toast = useToast();
  const [confirm, dialog] = useConfirm();
  const [selected, setSelected] = useState<string[]>(restaurant.admins.map((a) => a.id));
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const q = query.trim().toLowerCase();
  const choices = q
    ? userOptions.filter((u) => u.email.toLowerCase().includes(q) || (u.username ?? "").toLowerCase().includes(q))
    : userOptions;

  async function save() {
    const ok = await confirm({
      title: t("sa_admins_update_title"),
      message: tf("sa_admins_update_msg", { name: restaurant.name, count: selected.length }),
      confirmLabel: t("sa_save"),
    });
    if (!ok) return;
    setBusy(true);
    try {
      await superAdminService.setRestaurantAdmins(restaurant.id, selected);
      toast.success(tf("sa_toast_admins_saved", { name: restaurant.name }));
      await onSaved();
      onClose();
    } catch (err) {
      setError(apiErrorText(err, t));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {dialog}
      <p className="text-xs text-muted-foreground">{t("sa_admins_hint")}</p>
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("sa_admin_search_placeholder")}
          aria-label={t("sa_admin_search_label")}
          className={`${inputClass} pl-9`}
        />
      </div>
      <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
        {choices.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">{t("sa_no_user_found")}</p>
        ) : (
          choices.map((u) => (
            <label key={u.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
              <input
                type="checkbox"
                checked={selected.includes(u.id)}
                onChange={() => setSelected((s) => (s.includes(u.id) ? s.filter((x) => x !== u.id) : [...s, u.id]))}
                className="size-4 accent-[var(--accent,#10b981)]"
              />
              <span className="truncate">{u.email}</span>
              {u.username && <span className="text-muted-foreground">@{u.username}</span>}
              {!u.active && <span className="text-xs text-muted-foreground">{t("sa_user_disabled_paren")}</span>}
            </label>
          ))
        )}
      </div>
      <FieldError message={error} />
      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={save}
          className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {busy ? t("sa_saving") : `${t("sa_save")} (${selected.length})`}
        </button>
        <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
          {t("sa_cancel")}
        </button>
      </div>
    </div>
  );
}

export default function RestaurantsSection({
  restaurants,
  userOptions,
  filter,
  onFilterChange,
  query,
  onQueryChange,
  onChanged,
}: {
  restaurants: SuperAdminRestaurantDto[];
  userOptions: UserRefDto[];
  filter: RestaurantFilter;
  onFilterChange: (f: RestaurantFilter) => void;
  query: string;
  onQueryChange: (q: string) => void;
  onChanged: () => Promise<void>;
}) {
  const { t, tf } = useAdminLang();
  const toast = useToast();
  const router = useRouter();
  const [confirm, dialog] = useConfirm();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SuperAdminRestaurantDto | null>(null);
  const [assigning, setAssigning] = useState<SuperAdminRestaurantDto | null>(null);

  const fail = (err: unknown) => toast.error(apiErrorText(err, t));

  // ---- Filtre ve arama ----
  const matchers: Record<RestaurantFilter, (r: SuperAdminRestaurantDto) => boolean> = {
    "": () => true,
    noAdmin: (r) => r.admins.length === 0,
    noSettings: (r) => r.qrToken === null,
    inactive: (r) => !r.active,
  };
  const counts = {
    "": restaurants.length,
    noAdmin: restaurants.filter(matchers.noAdmin).length,
    noSettings: restaurants.filter(matchers.noSettings).length,
    inactive: restaurants.filter(matchers.inactive).length,
  } satisfies Record<RestaurantFilter, number>;

  const q = query.trim().toLowerCase();
  const filtered = restaurants.filter(matchers[filter]).filter(
    (r) =>
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.slug.toLowerCase().includes(q) ||
      r.admins.some((a) => a.email.toLowerCase().includes(q) || (a.username ?? "").toLowerCase().includes(q)),
  );

  const chips: { key: RestaurantFilter; label: string }[] = [
    { key: "", label: t("sa_filter_all") },
    { key: "noAdmin", label: t("sa_filter_no_admin") },
    { key: "noSettings", label: t("sa_filter_no_settings") },
    { key: "inactive", label: t("sa_filter_inactive") },
  ];

  // ---- İşlemler ----

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(r: SuperAdminRestaurantDto) {
    setEditing(r);
    setFormOpen(true);
  }

  async function toggleActive(r: SuperAdminRestaurantDto) {
    const disabling = r.active;
    const ok = await confirm({
      title: disabling ? t("sa_rest_deactivate_title") : t("sa_rest_activate_title"),
      message: disabling ? tf("sa_rest_deactivate_msg", { name: r.name }) : tf("sa_rest_activate_msg", { name: r.name }),
      confirmLabel: disabling ? t("sa_deactivate") : t("sa_activate"),
      danger: disabling,
    });
    if (!ok) return;
    try {
      await superAdminService.setRestaurantActive(r.id, !r.active);
      toast.success(tf(disabling ? "sa_toast_rest_deactivated" : "sa_toast_rest_activated", { name: r.name }));
      await onChanged();
    } catch (err) {
      fail(err);
    }
  }

  /**
   * Menü yedeğini kullanıcının seçtiği yere kaydeder. Konum penceresi tıklamayla birlikte açılmak zorunda olduğundan
   * önce konum seçilir, sonra dosya indirilir (büyük menüde beklerken tarayıcı izni kaybolmaz).
   */
  async function downloadBackup(r: SuperAdminRestaurantDto) {
    try {
      const target = await pickSaveTarget(backupName(r));
      if (!target) return; // Kullanıcı vazgeçti.
      toast.success(tf("sa_toast_backup_started", { name: r.name }));
      const blob = await superAdminService.downloadRestaurantBackup(r.id);
      const result = await target.write(blob);
      toast.success(tf(result === "saved" ? "sa_toast_backup_saved" : "sa_toast_backup_downloaded", { name: r.name }));
    } catch (err) {
      fail(err);
    }
  }

  async function remove(r: SuperAdminRestaurantDto) {
    const ok = await confirm({
      title: t("sa_rest_delete_title"),
      message: `${tf("sa_rest_delete_msg", { name: r.name, products: r.productCount })} ${t("sa_rest_delete_backup_hint")}`,
      confirmLabel: t("sa_delete_forever"),
      danger: true,
      requireText: r.slug,
      // Silmeden önce yedek: pencere açık kalır, yedek alındıktan sonra silme onaylanabilir.
      secondaryAction: { label: t("sa_backup_download"), run: () => downloadBackup(r) },
    });
    if (!ok) return;
    try {
      await superAdminService.removeRestaurant(r.id, r.slug);
      toast.success(tf("sa_toast_rest_deleted", { name: r.name }));
      await onChanged();
    } catch (err) {
      fail(err);
    }
  }

  async function copyLink(r: SuperAdminRestaurantDto) {
    try {
      await navigator.clipboard.writeText(menuUrl(r));
      toast.success(tf("sa_toast_link_copied", { name: r.name }));
    } catch {
      toast.error(t("sa_copy_failed"));
    }
  }

  const badge = "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold";

  return (
    <section>
      {dialog}
      <p className="mb-3 text-xs text-muted-foreground">{t("sa_restaurants_desc")}</p>

      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t("sa_search_rest_placeholder")}
            aria-label={t("sa_search_rest_label")}
            className={`${inputClass} pl-9`}
          />
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-accent/50 px-3 py-2 text-sm font-medium text-accent hover:bg-muted"
        >
          <Plus size={16} /> {t("sa_new_restaurant")}
        </button>
      </div>

      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label={t("sa_filter_status")}>
        {chips.map((c) => (
          <button
            key={c.key || "all"}
            onClick={() => onFilterChange(c.key)}
            aria-pressed={filter === c.key}
            className={`chip ${filter === c.key ? "chip-active" : ""}`}
          >
            {c.label} <span className="opacity-60">{counts[c.key]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          {restaurants.length === 0 ? t("sa_no_restaurants") : t("sa_no_match_restaurants")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((r) => {
            const noAdmin = r.admins.length === 0;
            const noSettings = r.qrToken === null;
            const noProducts = r.productCount === 0;
            return (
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
                      <span className={`${badge} border-border text-muted-foreground`}>{t("sa_inactive_badge")}</span>
                    )}
                    {noAdmin && (
                      <span className={`${badge} border-amber-500/50 text-amber-500`}>
                        <TriangleAlert size={10} /> {t("sa_badge_no_admin")}
                      </span>
                    )}
                    {noSettings && (
                      <span className={`${badge} border-amber-500/50 text-amber-500`}>
                        <TriangleAlert size={10} /> {t("sa_badge_no_settings")}
                      </span>
                    )}
                    {noProducts && (
                      <span className={`${badge} border-border text-muted-foreground`}>{t("sa_badge_no_products")}</span>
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
                  onClick={() => openEdit(r)}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                  aria-label={tf("sa_edit_rest_label", { name: r.name })}
                >
                  <Pencil size={14} /> {t("sa_edit")}
                </button>
                <a
                  href={menuUrl(r)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                  aria-label={tf("sa_open_menu_label", { name: r.name })}
                >
                  <Globe size={14} /> {t("sa_open_menu_short")}
                </a>
                <RowMenu
                  label={tf("sa_more_actions", { name: r.name })}
                  items={[
                    {
                      key: "admins",
                      label: t("sa_edit_admins"),
                      icon: <Users size={15} />,
                      onSelect: () => setAssigning(r),
                    },
                    {
                      key: "panel",
                      label: t("sa_open_panel"),
                      icon: <ExternalLink size={15} />,
                      onSelect: () => router.push(`/admin/${r.slug}`),
                    },
                    {
                      key: "copy",
                      label: t("sa_copy_link"),
                      icon: <Copy size={15} />,
                      onSelect: () => void copyLink(r),
                    },
                    {
                      key: "backup",
                      label: t("sa_backup_download"),
                      icon: <Download size={15} />,
                      onSelect: () => void downloadBackup(r),
                    },
                    {
                      key: "toggle",
                      label: r.active ? t("sa_deactivate") : t("sa_activate"),
                      icon: <Power size={15} />,
                      onSelect: () => void toggleActive(r),
                    },
                    {
                      key: "delete",
                      label: t("sa_delete_forever"),
                      icon: <Trash2 size={15} />,
                      onSelect: () => void remove(r),
                      danger: true,
                    },
                  ]}
                />
              </div>
            );
          })}
        </div>
      )}

      <Drawer
        open={formOpen}
        title={editing ? t("sa_rest_form_edit") : t("sa_rest_form_new")}
        onClose={() => setFormOpen(false)}
      >
        <RestaurantForm editing={editing} onClose={() => setFormOpen(false)} onSaved={onChanged} />
      </Drawer>

      <Drawer
        open={assigning !== null}
        title={assigning ? tf("sa_admins_heading", { name: assigning.name }) : ""}
        onClose={() => setAssigning(null)}
      >
        {assigning && (
          <AdminsForm
            restaurant={assigning}
            userOptions={userOptions}
            onClose={() => setAssigning(null)}
            onSaved={onChanged}
          />
        )}
      </Drawer>
    </section>
  );
}
