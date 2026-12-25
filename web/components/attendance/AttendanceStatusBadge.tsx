import { Badge } from "@/components/ui/badge";
import type { AttendanceStatus } from "@/types/attendance.types";

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  excused: "Excused",
};

export function AttendanceStatusBadge({
  status,
}: {
  status: AttendanceStatus;
}) {
  const variant =
    status === "present"
      ? "success"
      : status === "absent"
        ? "danger"
        : status === "late"
          ? "primary"
          : "info";

  return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
}
