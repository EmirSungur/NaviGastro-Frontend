"use client";

import { useEffect, useState } from "react";
import * as superAdminService from "@/services/superAdminService";
import type { PageDto, SuperAdminUserDto, UserListParams } from "@/services/backendTypes";
import { useAdminLang } from "@/lib/admin-i18n";
import { useSuperAdminData } from "./SuperAdminShell";
import UsersClient from "./UsersClient";
import { buildUsersQuery } from "./panelUrl";

/**
 * Kullanıcılar sayfası: liste durumu (sayfa, filtreler) burada tutulur ve adres çubuğuna yansır
 * (yenileyince ve bağlantı paylaşınca korunur). Ortak veri (restoranlar, sayaçlar) kabuktan gelir.
 */
export default function UsersView({
  initialPage,
  initialParams,
}: {
  initialPage: PageDto<SuperAdminUserDto>;
  initialParams: UserListParams;
}) {
  const { t } = useAdminLang();
  const { restaurants, reload } = useSuperAdminData();
  const [page, setPage] = useState(initialPage);
  const [params, setParams] = useState(initialParams);

  useEffect(() => {
    window.history.replaceState(null, "", `${window.location.pathname}${buildUsersQuery(params)}`);
  }, [params]);

  async function changeParams(patch: Partial<UserListParams>) {
    // Filtre/sıralama değişince ilk sayfaya dönülür; sadece sayfa değişiyorsa korunur.
    const next = { ...params, ...patch, page: patch.page ?? 0 };
    setParams(next);
    setPage(await superAdminService.listUsers(next));
  }

  async function onChanged() {
    const [users] = await Promise.all([superAdminService.listUsers(params), reload()]);
    // Silme sonrası sayfa boş kaldıysa bir önceki sayfaya dön.
    if (users.items.length === 0 && params.page > 0) {
      const prev = { ...params, page: params.page - 1 };
      setParams(prev);
      setPage(await superAdminService.listUsers(prev));
    } else {
      setPage(users);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{t("sa_users")}</h1>
      <UsersClient
        page={page}
        params={params}
        restaurants={restaurants}
        onParamsChange={changeParams}
        onChanged={onChanged}
      />
    </div>
  );
}
