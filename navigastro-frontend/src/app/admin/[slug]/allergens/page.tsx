import * as allergenService from "@/services/allergenService.server";
import { ApiError } from "@/services/apiClient";
import AllergensClient from "@/components/admin/AllergensClient";

export const revalidate = 0;

export default async function AdminAllergensPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const allergens = await allergenService.listServer(slug).catch((err) => {
    if (err instanceof ApiError) return null;
    throw err;
  });
  if (allergens === null) return null;

  return <AllergensClient initialAllergens={allergens} />;
}
