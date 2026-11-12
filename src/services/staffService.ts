import type { StaffMember } from "@/lib/types";
import { apiFetch } from "./apiClient";
import { revalidateMenu } from "./revalidateMenu";

export interface StaffWritePayload {
  fullName: string;
  photoUrl: string | null;
}

export async function list(slug: string): Promise<StaffMember[]> {
  return apiFetch<StaffMember[]>(`/admin/${slug}/staff`);
}

export async function create(slug: string, payload: StaffWritePayload): Promise<StaffMember> {
  const dto = await apiFetch<StaffMember>(`/admin/${slug}/staff`, { method: "POST", body: JSON.stringify(payload) });
  await revalidateMenu(slug);
  return dto;
}

export async function update(slug: string, id: string, payload: StaffWritePayload): Promise<StaffMember> {
  const dto = await apiFetch<StaffMember>(`/admin/${slug}/staff/${id}`, { method: "PUT", body: JSON.stringify(payload) });
  await revalidateMenu(slug);
  return dto;
}

export async function remove(slug: string, id: string): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/staff/${id}`, { method: "DELETE" });
  await revalidateMenu(slug);
}

export async function reorder(slug: string, orderedIds: string[]): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/staff/reorder`, { method: "POST", body: JSON.stringify({ orderedIds }) });
  await revalidateMenu(slug);
}
