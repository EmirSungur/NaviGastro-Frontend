"use client";

import { useState } from "react";
import * as superAdminService from "@/services/superAdminService";
import type {
  PageDto,
  SuperAdminRestaurantDto,
  SuperAdminStatsDto,
  SuperAdminUserDto,
  UserListParams,
  UserRefDto,
} from "@/services/backendTypes";
import StatsCards from "./StatsCards";
import UsersClient from "./UsersClient";
import RestaurantsSection from "./RestaurantsSection";
import { DEFAULT_PARAMS } from "./panelConstants";

/**
 * Kullanıcı ve restoran bölümleri aynı veriyi paylaştığı için (restoran adı/slug değişince kullanıcı
 * satırları, kullanıcı silinince restoran yönetici sayıları değişir) tüm veri burada tutulur.
 */
export default function SuperAdminPanel({
  initialUsers,
  initialRestaurants,
  initialOptions,
  initialStats,
}: {
  initialUsers: PageDto<SuperAdminUserDto>;
  initialRestaurants: SuperAdminRestaurantDto[];
  initialOptions: UserRefDto[];
  initialStats: SuperAdminStatsDto;
}) {
  const [usersPage, setUsersPage] = useState(initialUsers);
  const [params, setParams] = useState<UserListParams>(DEFAULT_PARAMS);
  const [restaurants, setRestaurants] = useState(initialRestaurants);
  const [options, setOptions] = useState(initialOptions);
  const [stats, setStats] = useState(initialStats);

  async function changeParams(patch: Partial<UserListParams>) {
    // Filtre/sıralama değişince ilk sayfaya dönülür; sadece sayfa değişiyorsa korunur.
    const next = { ...params, ...patch, page: patch.page ?? 0 };
    setParams(next);
    setUsersPage(await superAdminService.listUsers(next));
  }

  async function reloadAll() {
    const [u, r, o, s] = await Promise.all([
      superAdminService.listUsers(params),
      superAdminService.listRestaurants(),
      superAdminService.listUserOptions(),
      superAdminService.getStats(),
    ]);
    // Silme sonrası sayfa boş kaldıysa bir önceki sayfaya dön.
    if (u.items.length === 0 && params.page > 0) {
      const prev = { ...params, page: params.page - 1 };
      setParams(prev);
      setUsersPage(await superAdminService.listUsers(prev));
    } else {
      setUsersPage(u);
    }
    setRestaurants(r);
    setOptions(o);
    setStats(s);
  }

  return (
    <div className="flex flex-col gap-8">
      <StatsCards stats={stats} />
      <UsersClient
        page={usersPage}
        params={params}
        restaurants={restaurants}
        onParamsChange={changeParams}
        onChanged={reloadAll}
      />
      <RestaurantsSection restaurants={restaurants} userOptions={options} onChanged={reloadAll} />
    </div>
  );
}
