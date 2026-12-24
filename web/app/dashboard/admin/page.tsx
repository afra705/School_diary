import { RoleDashboardView } from "@/components/shared/RoleDashboardView";
import { USER_ROLES } from "@/constants/roles";

export default function AdminDashboardPage() {
  return (
    <RoleDashboardView
      expectedRole={USER_ROLES.ADMIN}
      title="Admin Dashboard"
      subtitle="Manage school classes, students, parents, and system configuration."
    />
  );
}
