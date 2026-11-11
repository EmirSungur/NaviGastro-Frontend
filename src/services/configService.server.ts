import { apiFetchServer } from "./apiServer";
import type { AppConfigDto } from "./backendTypes";

/** Sunucu sınırlarını okur; backend'e ulaşılamazsa null döner (sayfa yine açılır, sınırlar sunucuda zaten uygulanır). */
export async function getAppConfigServer(): Promise<AppConfigDto | null> {
  try {
    return await apiFetchServer<AppConfigDto>("/config");
  } catch {
    return null;
  }
}
