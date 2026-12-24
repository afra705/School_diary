import { ComingSoonSectionView } from "@/components/shared/ComingSoonSectionView";
import { USER_ROLES } from "@/constants/roles";

export default function ParentSectionPage() {
  return <ComingSoonSectionView expectedRole={USER_ROLES.PARENT} />;
}
