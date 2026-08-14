import Link from "next/link";
import { redirect } from "next/navigation";
import { UtensilsCrossed } from "lucide-react";
import * as restaurantService from "@/services/restaurantService.server";
import NoRestaurantMessage from "@/components/admin/NoRestaurantMessage";
import SelectRestaurantHeader from "@/components/admin/SelectRestaurantHeader";

export const revalidate = 0;

export default async function AdminRootPage() {
  let restaurants;
  try {
    restaurants = await restaurantService.listMineServer();
  } catch {
    redirect("/admin/login");
  }

  if (restaurants.length === 0) {
    return <NoRestaurantMessage />;
  }

  if (restaurants.length === 1) {
    redirect(`/admin/${restaurants[0].slug}`);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 px-4">
      <SelectRestaurantHeader />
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
