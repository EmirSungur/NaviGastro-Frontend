import * as staffService from "@/services/staffService.server";
import * as settingsService from "@/services/settingsService.server";
import { ApiError } from "@/services/apiClient";
import StaffClient from "@/components/admin/StaffClient";

export const revalidate = 0;

export default async function AdminStaffPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const [staff, settings] = await Promise.all([
    staffService.listServer(slug).catch((err) => {
      if (err instanceof ApiError) return null;
      throw err;
    }),
    settingsService.getForAdminServer(slug).catch((err) => {
      if (err instanceof ApiError) return null;
      throw err;
    }),
  ]);
  if (staff === null) return null;

  return <StaffClient initialStaff={staff} feedbackEnabled={settings?.feedbackByEmail ?? false} />;
}
