import { Badge } from "@/components/ui/badge";
import type { LeaveStatus } from "@/types/leave.types";

const STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  const variant =
    status === "approved"
      ? "success"
      : status === "rejected"
        ? "danger"
        : "primary";

  return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
}
