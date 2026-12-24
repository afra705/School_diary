import { RoleDashboardView } from "@/components/shared/RoleDashboardView";
import { USER_ROLES } from "@/constants/roles";

export default function ActivityCoordinatorDashboardPage() {
  return (
    <RoleDashboardView
      expectedRole={USER_ROLES.ACTIVITY_COORDINATOR}
      title="Activity Coordinator Dashboard"
      subtitle="Coordinate school events, extracurricular activities, and notices."
    />
  );
}
