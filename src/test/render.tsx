import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { AdminLangProvider } from "@/lib/admin-i18n";
import { RestaurantProvider } from "@/lib/restaurant-context";
import { EditLockProvider } from "@/lib/edit-lock";

/** Yönetim ekranlarının bağlamlarıyla (dil, restoran, düzenleme kilidi) bir bileşeni çizer. */
export function renderAdmin(ui: ReactElement) {
  return render(
    <AdminLangProvider>
      <RestaurantProvider restaurant={{ id: "r1", slug: "demo", name: "Demo" }}>
        <EditLockProvider superAdminView={false}>{ui}</EditLockProvider>
      </RestaurantProvider>
    </AdminLangProvider>,
  );
}
