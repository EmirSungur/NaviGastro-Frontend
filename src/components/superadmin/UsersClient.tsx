"use client";

import { useRef, useState } from "react";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  KeyRound,
  Pencil,
  Plus,
  Power,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { ApiError } from "@/services/apiClient";
import * as superAdminService from "@/services/superAdminService";
import type {
  BulkAction,
  PageDto,
  SuperAdminRestaurantDto,
  SuperAdminUserDto,
  UserListParams,
  UserRoleDto,
  UserSort,
} from "@/services/backendTypes";
import { apiErrorText } from "@/lib/api-error-text";
import { useAdminLang, type AdminDictKey } from "@/lib/admin-i18n";
import { useAppConfig } from "@/lib/app-config";
import { useConfirm } from "./ConfirmDialog";
import Drawer from "./Drawer";
import { FieldError, PasswordInput, fieldErrorsFor, inputClass } from "./FormParts";
import RowMenu from "./RowMenu";
import { useToast } from "./Toast";

const ROLE_KEY: Record<UserRoleDto, AdminDictKey> = {
  RESTAURANT_ADMIN: "sa_role_restaurant_admin",
  SUPER_ADMIN: "sa_role_super_admin",
};

const SORT_KEY: Record<UserSort, AdminDictKey> = {
  createdAt: "sa_sort_created",
  lastLogin: "sa_sort_last_login",
  email: "sa_sort_email",
};

interface FormState {
  email: string;
  username: string;
  password: string;
  role: UserRoleDto;
  restaurantIds: string[];
}

type FieldKey = "email" | "username" | "password";

function formatDate(iso: string | null, locale: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
}

function UserForm({
  editing,
  restaurants,
  onClose,
  onSaved,
}: {
  editing: SuperAdminUserDto | null;
  restaurants: SuperAdminRestaurantDto[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t, tf } = useAdminLang();
  const toast = useToast();
  const minPassword = useAppConfig()?.passwordMinLength;
  const [confirm, dialog] = useConfirm();
  const [form, setForm] = useState<FormState>(
    editing
      ? {
          email: editing.email,
          username: editing.username ?? "",
          password: "",
          role: editing.role,
          restaurantIds: editing.restaurants.map((r) => r.id),
        }
      : { email: "", username: "", password: "", role: "RESTAURANT_ADMIN", restaurantIds: [] },
  );
  const [errors, setErrors] = useState<Partial<Record<FieldKey | "general", string>>>({});
  const [busy, setBusy] = useState(false);

  function set<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [field]: value }));
    if (field === "email" || field === "username" || field === "password") {
      setErrors((e) => ({ ...e, [field]: undefined }));
    }
  }

  function toggleRestaurant(id: string) {
    setForm((f) => ({
      ...f,
      restaurantIds: f.restaurantIds.includes(id) ? f.restaurantIds.filter((r) => r !== id) : [...f.restaurantIds, id],
    }));
  }

  async function save() {
    const next: Partial<Record<FieldKey, string>> = {};
    if (!form.email.trim()) next.email = t("sa_email_required");
    const pw = form.password.trim();
    if (!editing && !pw) next.password = t("sa_pw_required");
    else if (pw && minPassword !== undefined && pw.length < minPassword)
      next.password = tf("err_password_too_short", { min: minPassword });
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    const email = form.email.trim();
    const ok = await confirm({
      title: editing ? t("sa_user_update_title") : t("sa_user_create_title"),
      message: editing ? tf("sa_user_update_msg", { email }) : tf("sa_user_create_msg", { email }),
      confirmLabel: editing ? t("sa_update") : t("sa_create"),
    });
    if (!ok) return;

    setBusy(true);
    setErrors({});
    const payload = {
      email,
      username: form.username.trim() || null,
      password: pw || null,
      role: form.role,
      restaurantIds: form.role === "SUPER_ADMIN" ? [] : form.restaurantIds,
    };
    try {
      if (editing) await superAdminService.updateUser(editing.id, payload);
      else await superAdminService.createUser(payload);
      toast.success(tf(editing ? "sa_toast_user_updated" : "sa_toast_user_created", { email }));
      await onSaved();
      onClose();
    } catch (err) {
      setErrors(
        fieldErrorsFor<FieldKey>(err, t, {
          EMAIL_TAKEN: "email",
          USERNAME_TAKEN: "username",
          USERNAME_INVALID: "username",
          PASSWORD_REQUIRED: "password",
          PASSWORD_TOO_SHORT: "password",
        }),
      );
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {dialog}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="user-email" className="text-xs font-medium text-muted-foreground">
          {t("sa_label_email")}
        </label>
        <input
          id="user-email"
          autoFocus
          type="email"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder="name@example.com"
          className={inputClass}
        />
        <FieldError message={errors.email} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="user-username" className="text-xs font-medium text-muted-foreground">
          {t("sa_label_username")}
        </label>
        <input
          id="user-username"
          value={form.username}
          onChange={(e) => set("username", e.target.value)}
          placeholder="username"
          className={inputClass}
        />
        <FieldError message={errors.username} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="user-password" className="text-xs font-medium text-muted-foreground">
          {editing ? t("sa_label_password_edit") : t("sa_label_password")}
        </label>
        <PasswordInput id="user-password" value={form.password} onChange={(v) => set("password", v)} />
        {minPassword !== undefined && (
          <p className="text-xs text-muted-foreground">{tf("sa_pw_min_hint", { min: minPassword })}</p>
        )}
        <FieldError message={errors.password} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="user-role" className="text-xs font-medium text-muted-foreground">
          {t("sa_label_role")}
        </label>
        <select
          id="user-role"
          value={form.role}
          onChange={(e) => set("role", e.target.value as UserRoleDto)}
          className={inputClass}
        >
          <option value="RESTAURANT_ADMIN">{t(ROLE_KEY.RESTAURANT_ADMIN)}</option>
          <option value="SUPER_ADMIN">{t(ROLE_KEY.SUPER_ADMIN)}</option>
        </select>
      </div>

      {form.role === "RESTAURANT_ADMIN" && (
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">{t("sa_label_restaurants")}</p>
          <p className="mb-2 text-xs text-muted-foreground">{t("sa_restaurants_hint")}</p>
          {restaurants.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("sa_no_restaurants_defined")}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {restaurants.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggleRestaurant(r.id)}
                  className={`chip ${form.restaurantIds.includes(r.id) ? "chip-active" : ""}`}
                >
                  <Store size={13} />
                  {r.name}
                  <span className="opacity-60">/{r.slug}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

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

function ResetPasswordForm({
  user,
  onClose,
  onSaved,
}: {
  user: SuperAdminUserDto;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t, tf } = useAdminLang();
  const toast = useToast();
  const minPassword = useAppConfig()?.passwordMinLength;
  const [confirm, dialog] = useConfirm();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    const pw = password.trim();
    if (!pw) return setError(t("sa_pw_required"));
    if (minPassword !== undefined && pw.length < minPassword) return setError(tf("err_password_too_short", { min: minPassword }));
    const ok = await confirm({
      title: t("sa_pw_reset_title"),
      message: tf("sa_pw_reset_msg", { email: user.email }),
      confirmLabel: t("sa_pw_change"),
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await superAdminService.updateUser(user.id, {
        email: user.email,
        username: user.username,
        password: pw,
        role: user.role,
        restaurantIds: user.restaurants.map((r) => r.id),
      });
      toast.success(tf("sa_toast_pw_changed", { email: user.email }));
      await onSaved();
      onClose();
    } catch (err) {
      setError(apiErrorText(err, t));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {dialog}
      <p className="text-sm text-muted-foreground">{user.email}</p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="reset-password" className="text-xs font-medium text-muted-foreground">
          {t("sa_label_new_password")}
        </label>
        <PasswordInput
          id="reset-password"
          value={password}
          onChange={(v) => {
            setPassword(v);
            setError(undefined);
          }}
        />
        {minPassword !== undefined && (
          <p className="text-xs text-muted-foreground">{tf("sa_pw_min_hint", { min: minPassword })}</p>
        )}
        <FieldError message={error} />
      </div>
      <div className="flex gap-2">
        <button
          disabled={busy}
          onClick={submit}
          className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {busy ? t("sa_saving") : t("sa_pw_change")}
        </button>
        <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
          {t("sa_cancel")}
        </button>
      </div>
    </div>
  );
}

function BulkRestaurantForm({
  count,
  restaurants,
  onClose,
  onPick,
}: {
  count: number;
  restaurants: SuperAdminRestaurantDto[];
  onClose: () => void;
  onPick: (restaurant: SuperAdminRestaurantDto) => Promise<void>;
}) {
  const { t, tf } = useAdminLang();
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{tf("sa_bulk_add_hint", { n: count })}</p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="bulk-restaurant" className="text-xs font-medium text-muted-foreground">
          {t("sa_bulk_pick_restaurant")}
        </label>
        <select id="bulk-restaurant" autoFocus value={id} onChange={(e) => setId(e.target.value)} className={inputClass}>
          <option value="">—</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} (/{r.slug})
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <button
          disabled={!id || busy}
          onClick={async () => {
            const r = restaurants.find((x) => x.id === id);
            if (!r) return;
            setBusy(true);
            try {
              await onPick(r);
            } finally {
              setBusy(false);
            }
          }}
          className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          {busy ? t("sa_saving") : t("sa_bulk_add_restaurant")}
        </button>
        <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
          {t("sa_cancel")}
        </button>
      </div>
    </div>
  );
}

export default function UsersClient({
  page,
  params,
  restaurants,
  onParamsChange,
  onChanged,
}: {
  page: PageDto<SuperAdminUserDto>;
  params: UserListParams;
  restaurants: SuperAdminRestaurantDto[];
  onParamsChange: (patch: Partial<UserListParams>) => Promise<void>;
  onChanged: () => Promise<void>;
}) {
  const { t, tf, locale } = useAdminLang();
  const toast = useToast();
  const [confirm, dialog] = useConfirm();
  const users = page.items;
  const totalPages = Math.max(1, Math.ceil(page.total / page.size));

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SuperAdminUserDto | null>(null);
  const [resetUser, setResetUser] = useState<SuperAdminUserDto | null>(null);
  const [bulkRestaurantOpen, setBulkRestaurantOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  // Her tuşta istek atmamak için kısa gecikme.
  const [queryInput, setQueryInput] = useState(params.q);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fail = (err: unknown) => toast.error(apiErrorText(err, t));

  function onQueryChange(value: string) {
    setQueryInput(value);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      setSelected([]);
      onParamsChange({ q: value }).catch(fail);
    }, 300);
  }

  function changeFilter(patch: Partial<UserListParams>) {
    setSelected([]);
    onParamsChange(patch).catch(fail);
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(user: SuperAdminUserDto) {
    setEditing(user);
    setFormOpen(true);
  }

  async function toggleActive(user: SuperAdminUserDto) {
    const disabling = user.active;
    const ok = await confirm({
      title: disabling ? t("sa_user_disable_title") : t("sa_user_enable_title"),
      message: disabling ? tf("sa_user_disable_msg", { email: user.email }) : tf("sa_user_enable_msg", { email: user.email }),
      confirmLabel: disabling ? t("sa_disable") : t("sa_enable"),
      danger: disabling,
    });
    if (!ok) return;
    try {
      await superAdminService.setUserActive(user.id, !user.active);
      toast.success(tf(disabling ? "sa_toast_user_disabled" : "sa_toast_user_enabled", { email: user.email }));
      await onChanged();
    } catch (err) {
      fail(err);
    }
  }

  async function resetTwoFactor(user: SuperAdminUserDto) {
    const ok = await confirm({
      title: t("sa_2fa_reset_title"),
      message: tf("sa_2fa_reset_msg", { email: user.email }),
      confirmLabel: t("sa_2fa_reset_confirm"),
      danger: true,
    });
    if (!ok) return;
    try {
      await superAdminService.resetTwoFactor(user.id);
      toast.success(tf("sa_toast_2fa_reset", { email: user.email }));
      await onChanged();
    } catch (err) {
      fail(err);
    }
  }

  async function remove(user: SuperAdminUserDto) {
    const ok = await confirm({
      title: t("sa_user_delete_title"),
      message: tf("sa_user_delete_msg", { email: user.email }),
      confirmLabel: t("sa_delete"),
      danger: true,
    });
    if (!ok) return;
    try {
      await superAdminService.removeUser(user.id);
      toast.success(tf("sa_toast_user_deleted", { email: user.email }));
      setSelected((s) => s.filter((id) => id !== user.id));
      await onChanged();
    } catch (err) {
      fail(err);
    }
  }

  const allOnPageSelected = users.length > 0 && users.every((u) => selected.includes(u.id));

  function toggleAllOnPage() {
    setSelected(allOnPageSelected ? [] : users.map((u) => u.id));
  }

  function toggleOne(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function runBulk(action: BulkAction, restaurantId?: string) {
    try {
      const res = await superAdminService.bulkUsers({ userIds: selected, action, restaurantId: restaurantId ?? null });
      setSelected([]);
      await onChanged();
      if (res.failures.length === 0) {
        toast.success(tf("sa_toast_bulk_done", { n: res.succeeded }));
      } else {
        const lines = res.failures
          .slice(0, 3)
          .map((f) => `${f.email}: ${apiErrorText(new ApiError(400, "", f.code), t)}`)
          .join("\n");
        toast.error(`${tf("sa_toast_bulk_partial", { ok: res.succeeded, fail: res.failures.length })}\n${lines}`);
      }
    } catch (err) {
      fail(err);
    }
  }

  async function bulkToggle(action: "ENABLE" | "DISABLE") {
    const disabling = action === "DISABLE";
    const ok = await confirm({
      title: disabling ? t("sa_bulk_disable_title") : t("sa_bulk_enable_title"),
      message: tf(disabling ? "sa_bulk_disable_msg" : "sa_bulk_enable_msg", { n: selected.length }),
      confirmLabel: disabling ? t("sa_disable") : t("sa_enable"),
      danger: disabling,
    });
    if (ok) await runBulk(action);
  }

  async function bulkAddRestaurant(restaurant: SuperAdminRestaurantDto) {
    const ok = await confirm({
      title: t("sa_bulk_add_title"),
      message: tf("sa_bulk_add_msg", { n: selected.length, name: restaurant.name }),
      confirmLabel: t("sa_bulk_add_restaurant"),
    });
    if (!ok) return;
    setBulkRestaurantOpen(false);
    await runBulk("ADD_RESTAURANT", restaurant.id);
  }

  const flagLabel =
    params.flag === "defaultPassword"
      ? t("sa_filter_flag_default_pw")
      : params.flag === "neverLoggedIn"
        ? t("sa_filter_flag_never")
        : null;

  const bulkBtn = "rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted";

  return (
    <section>
      {dialog}

      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={queryInput}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t("sa_search_users_placeholder")}
            aria-label={t("sa_search_users_label")}
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={params.role}
          onChange={(e) => changeFilter({ role: e.target.value as "" | UserRoleDto })}
          aria-label={t("sa_filter_role")}
          className={`${inputClass} !w-auto`}
        >
          <option value="">{t("sa_all_roles")}</option>
          <option value="RESTAURANT_ADMIN">{t(ROLE_KEY.RESTAURANT_ADMIN)}</option>
          <option value="SUPER_ADMIN">{t(ROLE_KEY.SUPER_ADMIN)}</option>
        </select>
        <select
          value={params.restaurantId}
          onChange={(e) => changeFilter({ restaurantId: e.target.value })}
          aria-label={t("sa_filter_restaurant")}
          className={`${inputClass} !w-auto`}
        >
          <option value="">{t("sa_all_restaurants")}</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          value={params.status}
          onChange={(e) => changeFilter({ status: e.target.value as "" | "active" | "inactive" })}
          aria-label={t("sa_filter_status")}
          className={`${inputClass} !w-auto`}
        >
          <option value="">{t("sa_all_statuses")}</option>
          <option value="active">{t("sa_status_active")}</option>
          <option value="inactive">{t("sa_disabled")}</option>
        </select>
        <select
          value={params.sort}
          onChange={(e) => changeFilter({ sort: e.target.value as UserSort })}
          aria-label={t("sa_sort_label")}
          className={`${inputClass} !w-auto`}
        >
          {(Object.keys(SORT_KEY) as UserSort[]).map((s) => (
            <option key={s} value={s}>
              {tf("sa_sort_by", { field: t(SORT_KEY[s]) })}
            </option>
          ))}
        </select>
        <button
          onClick={() => changeFilter({ dir: params.dir === "asc" ? "desc" : "asc" })}
          className="flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm"
          aria-label={params.dir === "asc" ? t("sa_sort_asc_label") : t("sa_sort_desc_label")}
          title={params.dir === "asc" ? t("sa_sort_asc") : t("sa_sort_desc")}
        >
          {params.dir === "asc" ? <ArrowUpAZ size={16} /> : <ArrowDownAZ size={16} />}
        </button>
        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-accent/50 px-3 py-2 text-sm font-medium text-accent hover:bg-muted"
        >
          <Plus size={16} /> {t("sa_new_user")}
        </button>
      </div>

      {flagLabel && (
        <div className="mb-3 flex items-center gap-2 text-sm">
          <span className="rounded-full border border-amber-500/40 bg-amber-500/5 px-3 py-1 text-xs font-medium">
            {t("sa_filter_label")}: {flagLabel}
          </span>
          <button
            onClick={() => changeFilter({ flag: "" })}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <X size={13} /> {t("sa_clear_filter")}
          </button>
        </div>
      )}

      {users.length > 0 && (
        <div className="mb-2 flex items-center gap-2 px-1 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={allOnPageSelected}
            onChange={toggleAllOnPage}
            aria-label={t("sa_select_all")}
            className="size-4 accent-[var(--accent,#10b981)]"
          />
          <span>{selected.length > 0 ? tf("sa_selected_count", { n: selected.length }) : t("sa_select_all")}</span>
        </div>
      )}

      {selected.length > 0 && (
        <div className="sticky top-2 z-20 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-accent/50 bg-card p-2 shadow-lg">
          <span className="px-2 text-sm font-medium">{tf("sa_selected_count", { n: selected.length })}</span>
          <button className={bulkBtn} onClick={() => bulkToggle("ENABLE")}>
            {t("sa_bulk_enable")}
          </button>
          <button className={`${bulkBtn} text-red-500`} onClick={() => bulkToggle("DISABLE")}>
            {t("sa_bulk_disable")}
          </button>
          <button className={bulkBtn} onClick={() => setBulkRestaurantOpen(true)}>
            {t("sa_bulk_add_restaurant")}
          </button>
          <button className="ml-auto text-xs text-muted-foreground hover:text-foreground" onClick={() => setSelected([])}>
            {t("sa_clear_selection")}
          </button>
        </div>
      )}

      {users.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">
          {page.total === 0 && !params.q && !params.role && !params.restaurantId && !params.status && !params.flag
            ? t("sa_no_users")
            : t("sa_no_match_users")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {users.map((user) => {
            const isSuper = user.role === "SUPER_ADMIN";
            return (
              <div
                key={user.id}
                className={`flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 ${
                  selected.includes(user.id) ? "border-accent/60" : "border-border"
                } ${user.active ? "" : "opacity-60"}`}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(user.id)}
                  onChange={() => toggleOne(user.id)}
                  aria-label={tf("sa_select_user", { email: user.email })}
                  className="size-4 shrink-0 accent-[var(--accent,#10b981)]"
                />
                <span
                  className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${
                    isSuper ? "accent-gradient text-accent-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isSuper ? <ShieldCheck size={18} /> : <UserRound size={18} />}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate font-medium">{user.email}</p>
                    {isSuper && (
                      <span className="rounded-full border border-accent/40 px-2 py-0.5 text-[10px] font-semibold text-accent">
                        {t(ROLE_KEY.SUPER_ADMIN)}
                      </span>
                    )}
                    {!user.active && (
                      <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {t("sa_disabled")}
                      </span>
                    )}
                    {user.defaultPassword && (
                      <span
                        className="flex items-center gap-1 rounded-full border border-red-500/40 px-2 py-0.5 text-[10px] font-semibold text-red-500"
                        title={t("sa_default_pw_tip")}
                      >
                        <ShieldAlert size={11} /> {t("sa_default_pw_badge")}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {user.username ? `@${user.username} · ` : ""}
                    {isSuper
                      ? t("sa_all_restaurants")
                      : user.restaurants.length > 0
                        ? user.restaurants.map((r) => r.name).join(", ")
                        : t("sa_no_restaurant_assigned")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {tf("sa_created_last_login", {
                      created: formatDate(user.createdAt, locale),
                      last: formatDate(user.lastLoginAt, locale),
                    })}
                  </p>
                </div>

                <button
                  onClick={() => openEdit(user)}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                  aria-label={tf("sa_edit_user_label", { email: user.email })}
                >
                  <Pencil size={14} /> {t("sa_edit")}
                </button>
                <RowMenu
                  label={tf("sa_more_actions", { name: user.email })}
                  items={[
                    {
                      key: "reset",
                      label: t("sa_pw_reset_title"),
                      icon: <KeyRound size={15} />,
                      onSelect: () => setResetUser(user),
                    },
                    ...(user.twoFactorEnabled
                      ? [
                          {
                            key: "reset-2fa",
                            label: t("sa_2fa_reset"),
                            icon: <ShieldCheck size={15} />,
                            onSelect: () => void resetTwoFactor(user),
                          },
                        ]
                      : []),
                    {
                      key: "toggle",
                      label: user.active ? t("sa_disable") : t("sa_enable"),
                      icon: <Power size={15} />,
                      onSelect: () => void toggleActive(user),
                    },
                    ...(isSuper
                      ? []
                      : [
                          {
                            key: "delete",
                            label: t("sa_delete"),
                            icon: <Trash2 size={15} />,
                            onSelect: () => void remove(user),
                            danger: true,
                          },
                        ]),
                  ]}
                />
              </div>
            );
          })}
        </div>
      )}

      {page.total > 0 && (
        <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>{tf("sa_pagination", { total: page.total, page: page.page + 1, pages: totalPages })}</span>
          <div className="flex gap-2">
            <button
              disabled={page.page === 0}
              onClick={() => changeFilter({ page: page.page - 1 })}
              className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
            >
              {t("sa_prev")}
            </button>
            <button
              disabled={page.page + 1 >= totalPages}
              onClick={() => changeFilter({ page: page.page + 1 })}
              className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
            >
              {t("sa_next")}
            </button>
          </div>
        </div>
      )}

      <Drawer
        open={formOpen}
        title={editing ? t("sa_user_form_edit") : t("sa_user_form_new")}
        onClose={() => setFormOpen(false)}
      >
        <UserForm
          editing={editing}
          restaurants={restaurants}
          onClose={() => setFormOpen(false)}
          onSaved={onChanged}
        />
      </Drawer>

      <Drawer
        open={resetUser !== null}
        title={t("sa_pw_reset_title")}
        onClose={() => setResetUser(null)}
      >
        {resetUser && <ResetPasswordForm user={resetUser} onClose={() => setResetUser(null)} onSaved={onChanged} />}
      </Drawer>

      <Drawer
        open={bulkRestaurantOpen}
        title={t("sa_bulk_add_restaurant")}
        onClose={() => setBulkRestaurantOpen(false)}
      >
        <BulkRestaurantForm
          count={selected.length}
          restaurants={restaurants}
          onClose={() => setBulkRestaurantOpen(false)}
          onPick={bulkAddRestaurant}
        />
      </Drawer>
    </section>
  );
}
