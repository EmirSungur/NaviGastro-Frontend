import * as settingsService from "@/services/settingsService.server";
import { ApiError } from "@/services/apiClient";
import SettingsClient from "@/components/admin/SettingsClient";

export const revalidate = 0;

export default async function AdminSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const settings = await settingsService.getForAdminServer(slug).catch((err) => {
    if (err instanceof ApiError) return undefined;
    throw err;
  });
  if (settings === undefined) return null;

  return <SettingsClient settings={settings} />;
}
