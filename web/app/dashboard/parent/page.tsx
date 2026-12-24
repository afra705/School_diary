import { RoleDashboardView } from "@/components/shared/RoleDashboardView";
import { USER_ROLES } from "@/constants/roles";

export default function ParentDashboardPage() {
  return (
    <RoleDashboardView
      expectedRole={USER_ROLES.PARENT}
      title="Parent Dashboard"
      subtitle="Stay connected with your linked children's school diary and progress."
    />
  );
}
