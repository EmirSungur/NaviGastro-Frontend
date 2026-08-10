import * as settingsService from "@/services/settingsService.server";
import { ApiError } from "@/services/apiClient";
import QrClient from "@/components/admin/QrClient";

export const revalidate = 0;

export default async function AdminQrPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const settings = await settingsService.getForAdminServer(slug).catch((err) => {
    if (err instanceof ApiError) return undefined;
    throw err;
  });
  if (settings === undefined) return null;

  return <QrClient settings={settings} />;
}
