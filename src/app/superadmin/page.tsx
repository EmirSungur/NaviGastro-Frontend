import { ApiError } from "@/services/apiClient";
import * as superAdminService from "@/services/superAdminService.server";
import AccessDenied from "@/components/superadmin/AccessDenied";
import SuperAdminPanel from "@/components/superadmin/SuperAdminPanel";
import { PAGE_SIZE } from "@/components/superadmin/panelConstants";

export const revalidate = 0;

export default async function SuperAdminUsersPage() {
  let users, restaurants, options, stats;
  try {
    [users, restaurants, options, stats] = await Promise.all([
      superAdminService.listUsersServer(PAGE_SIZE),
      superAdminService.listRestaurantsServer(),
      superAdminService.listUserOptionsServer(),
      superAdminService.getStatsServer(),
    ]);
  } catch (err) {
    // Backend 403 döndüyse kullanıcı giriş yapmış ama süper admin değil.
    if (err instanceof ApiError && (err.status === 403 || err.status === 401)) {
      return <AccessDenied />;
    }
    throw err;
  }

  return (
    <SuperAdminPanel
      initialUsers={users}
      initialRestaurants={restaurants}
      initialOptions={options}
      initialStats={stats}
    />
  );
}
