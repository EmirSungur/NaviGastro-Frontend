"use client";

import { useRef, useState } from "react";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  Eye,
  EyeOff,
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
} from "lucide-react";
import * as superAdminService from "@/services/superAdminService";
import type {
  PageDto,
  SuperAdminRestaurantDto,
  SuperAdminUserDto,
  UserListParams,
  UserRoleDto,
  UserSort,
} from "@/services/backendTypes";
import { ApiError } from "@/services/apiClient";
import { apiErrorText } from "@/lib/api-error-text";
import { useAdminLang, type AdminDictKey } from "@/lib/admin-i18n";
import { useAppConfig } from "@/lib/app-config";
import { useConfirm } from "./ConfirmDialog";

const ROLE_KEY: Record<UserRoleDto, AdminDictKey> = {
  RESTAURANT_ADMIN: "sa_role_restaurant_admin",
  SUPER_ADMIN: "sa_role_super_admin",
};

interface FormState {
  email: string;
  username: string;
  password: string;
  role: UserRoleDto;
  restaurantIds: string[];
}

const EMPTY_FORM: FormState = {
  email: "",
  username: "",
  password: "",
  role: "RESTAURANT_ADMIN",
  restaurantIds: [],
};

type FieldErrors = Partial<Record<"email" | "username" | "password" | "general", string>>;

/** Backend'in hata koduna göre hatayı ilgili form alanına bağlar; kodsuz/diğer hatalar genel hata olur. */
function toFieldErrors(err: unknown, t: (key: AdminDictKey) => string): FieldErrors {
  const message = apiErrorText(err, t);
  const code = err instanceof ApiError ? err.code : undefined;
  if (code === "EMAIL_TAKEN") return { email: message };
  if (code === "USERNAME_TAKEN") return { username: message };
  if (code === "PASSWORD_REQUIRED" || code === "PASSWORD_TOO_SHORT") return { password: message };
  return { general: message };
}

function formatDate(iso: string | null, locale: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });
}

const inputClass =
  "w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2";

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  const { t } = useAdminLang();
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "••••••••"}
        autoComplete="new-password"
        className={`${inputClass} pr-10`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground"
        aria-label={visible ? t("sa_pw_hide") : t("sa_pw_show")}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-xs text-red-600">{message}</p> : null;
}

const SORT_KEY: Record<UserSort, AdminDictKey> = {
  createdAt: "sa_sort_created",
  lastLogin: "sa_sort_last_login",
  email: "sa_sort_email",
};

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
  const appConfig = useAppConfig();
  const minPassword = appConfig?.passwordMinLength;
  const users = page.items;
  const totalPages = Math.max(1, Math.ceil(page.total / page.size));
  const [confirm, dialog] = useConfirm();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [resetUser, setResetUser] = useState<SuperAdminUserDto | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [listError, setListError] = useState<string | null>(null);

  // Arama kutusu yazarken her tuşta istek atmasın diye kısa bir gecikmeyle sunucuya gider.
  const [queryInput, setQueryInput] = useState(params.q);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  function onQueryChange(value: string) {
    setQueryInput(value);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      onParamsChange({ q: value }).catch((err) => setListError(apiErrorText(err, t)));
    }, 300);
  }

  function changeFilter(patch: Partial<UserListParams>) {
    setListError(null);
    onParamsChange(patch).catch((err) => setListError(apiErrorText(err, t)));
  }

  async function toggleActive(user: SuperAdminUserDto) {
    const disabling = user.active;
    const ok = await confirm({
      title: disabling ? t("sa_user_disable_title") : t("sa_user_enable_title"),
      message: disabling
        ? tf("sa_user_disable_msg", { email: user.email })
        : tf("sa_user_enable_msg", { email: user.email }),
      confirmLabel: disabling ? t("sa_disable") : t("sa_enable"),
      danger: disabling,
    });
    if (!ok) return;
    setListError(null);
    try {
      await superAdminService.setUserActive(user.id, !user.active);
      await onChanged();
    } catch (err) {
      setListError(apiErrorText(err, t));
    }
  }

  function resetForms() {
    setAdding(false);
    setEditingId(null);
    setResetUser(null);
    setResetPassword("");
    setForm(EMPTY_FORM);
    setErrors({});
  }

  function startAdd() {
    resetForms();
    setAdding(true);
  }

  function startEdit(user: SuperAdminUserDto) {
    resetForms();
    setEditingId(user.id);
    setForm({
      email: user.email,
      username: user.username ?? "",
      password: "",
      role: user.role,
      restaurantIds: user.restaurants.map((r) => r.id),
    });
  }

  function startReset(user: SuperAdminUserDto) {
    resetForms();
    setResetUser(user);
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!form.email.trim()) next.email = "E-posta zorunludur";
    const pw = form.password.trim();
    if (!editingId && !pw) next.password = t("sa_pw_required");
    else if (pw && minPassword !== undefined && pw.length < minPassword)
      next.password = tf("err_password_too_short", { min: minPassword });
    return next;
  }

  async function handleSave() {
    const found = validate();
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    const ok = await confirm({
      title: editingId ? t("sa_user_update_title") : t("sa_user_create_title"),
      message: editingId
        ? tf("sa_user_update_msg", { email: form.email.trim() })
        : tf("sa_user_create_msg", { email: form.email.trim() }),
      confirmLabel: editingId ? t("sa_update") : t("sa_create"),
    });
    if (!ok) return;

    setBusy(true);
    setErrors({});
    const payload = {
      email: form.email.trim(),
      username: form.username.trim() || null,
      password: form.password.trim() || null,
      role: form.role,
      restaurantIds: form.role === "SUPER_ADMIN" ? [] : form.restaurantIds,
    };
    try {
      if (editingId) await superAdminService.updateUser(editingId, payload);
      else await superAdminService.createUser(payload);
      await onChanged();
    } catch (err) {
      setBusy(false);
      setErrors(toFieldErrors(err, t));
      return;
    }
    setBusy(false);
    resetForms();
  }

  async function handleReset() {
    if (!resetUser) return;
    const pw = resetPassword.trim();
    if (minPassword !== undefined && pw.length < minPassword) {
      setErrors({ password: tf("err_password_too_short", { min: minPassword }) });
      return;
    }
    const ok = await confirm({
      title: t("sa_pw_reset_title"),
      message: tf("sa_pw_reset_msg", { email: resetUser.email }),
      confirmLabel: t("sa_pw_change"),
      danger: true,
    });
    if (!ok) return;

    setBusy(true);
    setErrors({});
    try {
      await superAdminService.updateUser(resetUser.id, {
        email: resetUser.email,
        username: resetUser.username,
        password: pw,
        role: resetUser.role,
        restaurantIds: resetUser.restaurants.map((r) => r.id),
      });
      await onChanged();
    } catch (err) {
      setBusy(false);
      setErrors(toFieldErrors(err, t));
      return;
    }
    setBusy(false);
    resetForms();
  }

  async function remove(user: SuperAdminUserDto) {
    const ok = await confirm({
      title: t("sa_user_delete_title"),
      message: tf("sa_user_delete_msg", { email: user.email }),
      confirmLabel: t("sa_delete"),
      danger: true,
    });
    if (!ok) return;
    setListError(null);
    try {
      await superAdminService.removeUser(user.id);
      await onChanged();
    } catch (err) {
      setListError(apiErrorText(err, t));
    }
  }

  function toggleRestaurant(id: string) {
    setForm((f) => ({
      ...f,
      restaurantIds: f.restaurantIds.includes(id) ? f.restaurantIds.filter((r) => r !== id) : [...f.restaurantIds, id],
    }));
  }

  const formOpen = adding || editingId !== null;

  return (
    <section>
      {dialog}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("sa_users")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("sa_users_desc")}
          </p>
        </div>
        <button
          onClick={startAdd}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          <Plus size={16} /> {t("sa_new_user")}
        </button>
      </div>

      {listError && <p className="mb-3 text-sm text-red-600">{listError}</p>}

      {formOpen && (
        <div className="mb-4 flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">{editingId ? t("sa_user_form_edit") : t("sa_user_form_new")}</p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="user-email" className="text-xs font-medium text-muted-foreground">
                {t("sa_label_email")}
              </label>
              <input
                id="user-email"
                autoFocus
                type="email"
                value={form.email}
                onChange={(e) => {
                  setForm((f) => ({ ...f, email: e.target.value }));
                  setErrors((er) => ({ ...er, email: undefined }));
                }}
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
                onChange={(e) => {
                  setForm((f) => ({ ...f, username: e.target.value }));
                  setErrors((er) => ({ ...er, username: undefined }));
                }}
                placeholder="username"
                className={inputClass}
              />
              <FieldError message={errors.username} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="user-password" className="text-xs font-medium text-muted-foreground">
                {editingId ? t("sa_label_password_edit") : t("sa_label_password")}
              </label>
              <PasswordInput
                id="user-password"
                value={form.password}
                onChange={(v) => {
                  setForm((f) => ({ ...f, password: v }));
                  setErrors((er) => ({ ...er, password: undefined }));
                }}
              />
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
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as UserRoleDto }))}
                className={inputClass}
              >
                <option value="RESTAURANT_ADMIN">{t(ROLE_KEY.RESTAURANT_ADMIN)}</option>
                <option value="SUPER_ADMIN">{t(ROLE_KEY.SUPER_ADMIN)}</option>
              </select>
            </div>
          </div>

          {form.role === "RESTAURANT_ADMIN" && (
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground">{t("sa_label_restaurants")}</p>
              <p className="mb-2 text-xs text-muted-foreground">
                {t("sa_restaurants_hint")}
              </p>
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
              onClick={handleSave}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {busy ? t("sa_saving") : t("sa_save")}
            </button>
            <button onClick={resetForms} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              {t("sa_cancel")}
            </button>
          </div>
        </div>
      )}

      {resetUser && (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">{tf("sa_pw_reset_heading", { email: resetUser.email })}</p>
          <div className="flex max-w-sm flex-col gap-1.5">
            <label htmlFor="reset-password" className="text-xs font-medium text-muted-foreground">
              {t("sa_label_new_password")}
            </label>
            <PasswordInput
              id="reset-password"
              value={resetPassword}
              onChange={(v) => {
                setResetPassword(v);
                setErrors({});
              }}
            />
            {minPassword !== undefined && (
              <p className="text-xs text-muted-foreground">{tf("sa_pw_min_hint", { min: minPassword })}</p>
            )}
            <FieldError message={errors.password ?? errors.general} />
          </div>
          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={handleReset}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {busy ? t("sa_saving") : t("sa_pw_change")}
            </button>
            <button onClick={resetForms} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              {t("sa_cancel")}
            </button>
          </div>
        </div>
      )}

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
      </div>

      {users.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">
          {page.total === 0 && !params.q && !params.role && !params.restaurantId && !params.status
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
                className={`flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3 ${
                  user.active ? "" : "opacity-60"
                }`}
              >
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
                  onClick={() => startEdit(user)}
                  className="text-muted-foreground hover:text-foreground"
                  title={t("sa_edit")}
                  aria-label={tf("sa_edit_user_label", { email: user.email })}
                >
                  <Pencil size={17} />
                </button>
                <button
                  onClick={() => startReset(user)}
                  className="text-muted-foreground hover:text-foreground"
                  title={t("sa_pw_reset_title")}
                  aria-label={tf("sa_reset_pw_label", { email: user.email })}
                >
                  <KeyRound size={17} />
                </button>
                <button
                  onClick={() => toggleActive(user)}
                  className={user.active ? "text-muted-foreground hover:text-foreground" : "text-accent"}
                  title={user.active ? t("sa_disable") : t("sa_enable")}
                  aria-label={tf(user.active ? "sa_disable_user_label" : "sa_enable_user_label", { email: user.email })}
                >
                  <Power size={17} />
                </button>
                <button
                  onClick={() => remove(user)}
                  className="text-red-600"
                  title={t("sa_delete")}
                  aria-label={tf("sa_delete_user_label", { email: user.email })}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {page.total > 0 && (
        <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {tf("sa_pagination", { total: page.total, page: page.page + 1, pages: totalPages })}
          </span>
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
    </section>
  );
}
