import { RoleDashboardView } from "@/components/shared/RoleDashboardView";
import { USER_ROLES } from "@/constants/roles";

export default function StudentDashboardPage() {
  return (
    <RoleDashboardView
      expectedRole={USER_ROLES.STUDENT}
      title="Student Dashboard"
      subtitle="View your school diary, class updates, and daily academic schedule."
    />
  );
}
