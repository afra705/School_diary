import { RoleDashboardView } from "@/components/shared/RoleDashboardView";
import { USER_ROLES } from "@/constants/roles";

export default function TeacherDashboardPage() {
  return (
    <RoleDashboardView
      expectedRole={USER_ROLES.TEACHER}
      title="Teacher Dashboard"
      subtitle="Access your assigned classes, daily diary entries, and student updates."
    />
  );
}
