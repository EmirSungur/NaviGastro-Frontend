"use client";

import { createContext, useContext, type ReactNode } from "react";

export interface RestaurantInfo {
  id: string;
  slug: string;
  name: string;
}

const RestaurantContext = createContext<RestaurantInfo | null>(null);

export function RestaurantProvider({
  restaurant,
  children,
}: {
  restaurant: RestaurantInfo;
  children: ReactNode;
}) {
  return <RestaurantContext.Provider value={restaurant}>{children}</RestaurantContext.Provider>;
}

export function useRestaurant(): RestaurantInfo {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error("useRestaurant() must be used within a RestaurantProvider (admin layout).");
  }
  return ctx;
}
