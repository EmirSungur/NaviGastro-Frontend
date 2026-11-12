import type { StaffMember } from "@/lib/types";
import { apiFetchServer } from "./apiServer";

export async function listServer(slug: string): Promise<StaffMember[]> {
  return apiFetchServer<StaffMember[]>(`/admin/${slug}/staff`);
}
