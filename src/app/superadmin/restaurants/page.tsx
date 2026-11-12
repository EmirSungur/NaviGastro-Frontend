import { parseRestaurantsState } from "@/components/superadmin/panelUrl";
import RestaurantsView from "@/components/superadmin/RestaurantsView";

export const revalidate = 0;

export default async function SuperAdminRestaurantsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const state = parseRestaurantsState(await searchParams);
  return <RestaurantsView initialState={state} />;
}
