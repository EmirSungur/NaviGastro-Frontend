import type { Settings } from "@/lib/types";
import { apiFetchServer } from "./apiServer";

export async function getForAdminServer(slug: string): Promise<Settings | null> {
  const dto = await apiFetchServer<Settings | null>(`/admin/${slug}/settings`);
  return dto ?? null;
}
