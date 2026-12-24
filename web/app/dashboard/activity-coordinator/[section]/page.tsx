import { ComingSoonSectionView } from "@/components/shared/ComingSoonSectionView";
import { USER_ROLES } from "@/constants/roles";

export default function ActivityCoordinatorSectionPage() {
  return (
    <ComingSoonSectionView expectedRole={USER_ROLES.ACTIVITY_COORDINATOR} />
  );
}
