import type { Settings } from "@/lib/types";
import { apiFetchServer } from "./apiServer";
import type { SettingsAdminDto } from "./backendTypes";
import { mapSettingsAdmin } from "./mappers";

export async function getForAdminServer(slug: string): Promise<Settings | null> {
  const dto = await apiFetchServer<SettingsAdminDto | null>(`/admin/${slug}/settings`);
  return dto ? mapSettingsAdmin(dto) : null;
}
