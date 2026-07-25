import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getRestaurantsForCurrentUser } from "@/lib/restaurant-server";
import { UtensilsCrossed } from "lucide-react";

export const revalidate = 0;

export default async function AdminRootPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const restaurants = await getRestaurantsForCurrentUser(supabase);

  if (restaurants.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Hesabınıza bağlı bir restoran yok</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Bu hesap herhangi bir restoranın yöneticisi olarak tanımlanmamış. Lütfen sistem yöneticinizle iletişime geçin.
        </p>
      </div>
    );
  }

  if (restaurants.length === 1) {
    redirect(`/admin/${restaurants[0].slug}`);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-4">
      <div className="text-center">
        <h1 className="text-xl font-bold">Restoranınızı seçin</h1>
        <p className="text-sm text-muted-foreground">Birden fazla restoranın yöneticisisiniz.</p>
      </div>
      <div className="flex flex-col gap-2">
        {restaurants.map((r) => (
          <Link
            key={r.id}
            href={`/admin/${r.slug}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-card-hover"
          >
            <span className="flex size-9 items-center justify-center rounded-full accent-gradient text-accent-foreground">
              <UtensilsCrossed size={16} />
            </span>
            <span className="font-medium">{r.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
