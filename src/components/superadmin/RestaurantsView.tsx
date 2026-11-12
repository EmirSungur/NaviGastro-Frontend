"use client";

import { useEffect, useState } from "react";
import { useAdminLang } from "@/lib/admin-i18n";
import RestaurantsSection from "./RestaurantsSection";
import { useSuperAdminData } from "./SuperAdminShell";
import { buildRestaurantsQuery, type RestaurantFilter, type RestaurantsUrlState } from "./panelUrl";

/** Restoranlar sayfası: filtre ve arama burada tutulur, adres çubuğuna yansır. Liste kabuktaki ortak veriden gelir. */
export default function RestaurantsView({ initialState }: { initialState: RestaurantsUrlState }) {
  const { t } = useAdminLang();
  const { restaurants, options, reload } = useSuperAdminData();
  const [filter, setFilter] = useState<RestaurantFilter>(initialState.filter);
  const [query, setQuery] = useState(initialState.query);

  useEffect(() => {
    window.history.replaceState(null, "", `${window.location.pathname}${buildRestaurantsQuery({ filter, query })}`);
  }, [filter, query]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{t("sa_restaurants")}</h1>
      <RestaurantsSection
        restaurants={restaurants}
        userOptions={options}
        filter={filter}
        onFilterChange={setFilter}
        query={query}
        onQueryChange={setQuery}
        onChanged={reload}
      />
    </div>
  );
}
