import { ShieldAlert } from "lucide-react";
import { ApiError } from "@/services/apiClient";
import * as superAdminService from "@/services/superAdminService.server";
import UsersClient from "@/components/superadmin/UsersClient";

export const revalidate = 0;

export default async function SuperAdminUsersPage() {
  let users, restaurants;
  try {
    [users, restaurants] = await Promise.all([
      superAdminService.listUsersServer(),
      superAdminService.listRestaurantsServer(),
    ]);
  } catch (err) {
    // Backend 403 döndüyse kullanıcı giriş yapmış ama süper admin değil.
    if (err instanceof ApiError && (err.status === 403 || err.status === 401)) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShieldAlert size={22} />
          </span>
          <h1 className="text-xl font-bold">Bu sayfaya erişim yetkiniz yok</h1>
          <p className="max-w-xs text-sm text-muted-foreground">
            Süper admin paneli yalnızca platform yöneticileri içindir. Restoran panelinize dönmek için
            çıkış yapıp tekrar giriş yapabilirsiniz.
          </p>
        </div>
      );
    }
    throw err;
  }

  return <UsersClient initialUsers={users} restaurants={restaurants} />;
}
