"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Plus, Pencil, Trash2, Lock, LockOpen, ShieldCheck, Store, UserRound } from "lucide-react";
import * as superAdminService from "@/services/superAdminService";
import type { RestaurantSummaryDto, SuperAdminUserDto, UserRoleDto } from "@/services/backendTypes";

const ROLE_LABEL: Record<UserRoleDto, string> = {
  RESTAURANT_ADMIN: "Restoran Yöneticisi",
  SUPER_ADMIN: "Süper Admin",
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

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export default function UsersClient({
  initialUsers,
  restaurants,
}: {
  initialUsers: SuperAdminUserDto[];
  restaurants: RestaurantSummaryDto[];
}) {
  const [users, setUsers] = useState(initialUsers);
  const [locked, setLocked] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setUsers(await superAdminService.listUsers());
  }

  function startAdd() {
    if (locked) return;
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setAdding(true);
  }

  function startEdit(user: SuperAdminUserDto) {
    if (locked) return;
    setAdding(false);
    setError(null);
    setEditingId(user.id);
    setForm({
      email: user.email,
      username: user.username ?? "",
      // Şifre alanı düzenlemede bilerek boş: doldurulmazsa mevcut şifre korunur.
      password: "",
      role: user.role,
      restaurantIds: user.restaurants.map((r) => r.id),
    });
  }

  function cancelForm() {
    setAdding(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleSave() {
    if (!form.email.trim()) {
      setError("E-posta zorunludur");
      return;
    }
    setBusy(true);
    setError(null);

    const payload = {
      email: form.email.trim(),
      username: form.username.trim() || null,
      password: form.password.trim() || null,
      role: form.role,
      restaurantIds: form.restaurantIds,
    };

    try {
      if (editingId) {
        await superAdminService.updateUser(editingId, payload);
      } else {
        await superAdminService.createUser(payload);
      }
    } catch (err) {
      setBusy(false);
      setError(errorText(err));
      return;
    }

    setBusy(false);
    cancelForm();
    refresh();
  }

  async function remove(user: SuperAdminUserDto) {
    if (locked) return;
    if (!confirm(`"${user.email}" kullanıcısı kalıcı olarak silinecek. Onaylıyor musunuz?`)) return;
    setError(null);
    try {
      await superAdminService.removeUser(user.id);
    } catch (err) {
      setError(errorText(err));
      return;
    }
    refresh();
  }

  function toggleRestaurant(id: string) {
    setForm((f) => ({
      ...f,
      restaurantIds: f.restaurantIds.includes(id)
        ? f.restaurantIds.filter((r) => r !== id)
        : [...f.restaurantIds, id],
    }));
  }

  const formOpen = adding || editingId !== null;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kullanıcılar</h1>
          <p className="text-sm text-muted-foreground">
            Platformu kullanan restoran yöneticilerini ve süper adminleri yönetin.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setLocked((v) => !v)}
            className={`flex min-w-[108px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
              locked ? "border-border" : "border-accent/50 text-accent"
            }`}
            title={locked ? "Değişiklik yapmak için kilidi açın" : "Değişikliklere açık"}
          >
            {locked ? <Lock size={15} /> : <LockOpen size={15} />}
            {locked ? "Kilitli" : "Açık"}
          </button>
          <button
            onClick={startAdd}
            disabled={locked}
            title={locked ? "Eklemek için kilidi açın" : undefined}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg accent-gradient px-3.5 py-2 text-sm font-semibold text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> Yeni Kullanıcı
          </button>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {formOpen && (
        <div className="mb-4 flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">{editingId ? "Kullanıcıyı düzenle" : "Yeni kullanıcı"}</p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">E-posta *</label>
              <input
                autoFocus
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="ornek@restoran.com"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">Kullanıcı adı (isteğe bağlı)</label>
              <input
                value={form.username}
                onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                placeholder="kullanici_adi"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                {editingId ? "Yeni şifre (boş bırakılırsa değişmez)" : "Şifre *"}
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">Rol</label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as UserRoleDto }))}
                className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              >
                <option value="RESTAURANT_ADMIN">{ROLE_LABEL.RESTAURANT_ADMIN}</option>
                <option value="SUPER_ADMIN">{ROLE_LABEL.SUPER_ADMIN}</option>
              </select>
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs font-medium text-muted-foreground">Yetkili olduğu restoranlar</p>
            <p className="mb-2 text-xs text-muted-foreground">
              Seçilmezse kullanıcı giriş yapabilir ama yönetebileceği bir restoran olmaz.
            </p>
            {restaurants.length === 0 ? (
              <p className="text-sm text-muted-foreground">Henüz tanımlı bir restoran yok.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {restaurants.map((r) => {
                  const active = form.restaurantIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleRestaurant(r.id)}
                      className={`chip ${active ? "chip-active" : ""}`}
                    >
                      <Store size={13} />
                      {r.name}
                      <span className="opacity-60">/{r.slug}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              disabled={busy || !form.email.trim()}
              onClick={handleSave}
              className="rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              {busy ? "Kaydediliyor..." : "Kaydet"}
            </button>
            <button onClick={cancelForm} className="rounded-lg border border-border px-4 py-2 text-sm font-medium">
              Vazgeç
            </button>
          </div>
        </div>
      )}

      {users.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">Henüz kullanıcı yok.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {users.map((user) => {
            const isSuper = user.role === "SUPER_ADMIN";
            return (
              <div
                key={user.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3"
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
                        {ROLE_LABEL.SUPER_ADMIN}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {user.username ? `@${user.username} · ` : ""}
                    {user.restaurants.length > 0
                      ? user.restaurants.map((r) => r.name).join(", ")
                      : "Restoran atanmamış"}
                  </p>
                </div>

                <button
                  onClick={() => startEdit(user)}
                  disabled={locked}
                  className="text-muted-foreground disabled:cursor-not-allowed disabled:opacity-30"
                  title={locked ? "Düzenlemek için kilidi açın" : undefined}
                >
                  <Pencil size={17} />
                </button>
                <button
                  onClick={() => remove(user)}
                  disabled={locked}
                  className="text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                  title={locked ? "Silmek için kilidi açın" : undefined}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {restaurants.length > 0 && (
        <div className="mt-8">
          <p className="mb-1 text-sm font-semibold">Restoranlar</p>
          <p className="mb-3 text-xs text-muted-foreground">
            Bir restoranın panelini açtığınızda salt okunur modda görürsünüz; değişiklik yapmak için
            üstteki düzenleme kilidini açmanız gerekir.
          </p>
          <div className="flex flex-col gap-2">
            {restaurants.map((r) => (
              <Link
                key={r.id}
                href={`/admin/${r.slug}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-accent/40"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Store size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.name}</p>
                  <p className="truncate text-sm text-muted-foreground">/{r.slug}</p>
                </div>
                <ExternalLink size={16} className="shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
