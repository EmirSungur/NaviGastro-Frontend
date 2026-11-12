import { apiFetchServer } from "./apiServer";
import type { AppConfigDto } from "./backendTypes";

export async function getAppConfigServer(): Promise<AppConfigDto | null> {
  try {
    return await apiFetchServer<AppConfigDto>("/config");
  } catch {
    return null;
  }
}
