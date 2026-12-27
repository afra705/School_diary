import { Badge } from "@/components/ui/badge";
import type { HomeworkStatus } from "@/types/homework.types";

export function HomeworkStatusBadge({ status }: { status: HomeworkStatus }) {
  return (
    <Badge variant={status === "published" ? "success" : "neutral"}>
      {status === "published" ? "Published" : "Archived"}
    </Badge>
  );
}

export function HomeworkDueBadge({
  dueDate,
  today,
}: {
  dueDate: string;
  today: string;
}) {
  if (!today) {
    return null;
  }

  if (dueDate < today) {
    return <Badge variant="danger">Overdue</Badge>;
  }

  if (dueDate === today) {
    return <Badge variant="primary">Due Today</Badge>;
  }

  return <Badge variant="info">Upcoming</Badge>;
}
