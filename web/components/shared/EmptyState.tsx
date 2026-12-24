import { Inbox } from "lucide-react";
import { Card } from "@/components/ui/card";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <Card className="p-10 text-center flex flex-col items-center justify-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-[#FEF9C3] border border-[#FDE68A] text-[#1F2937] flex items-center justify-center">
        {icon ?? <Inbox className="w-6 h-6" />}
      </div>
      <div className="space-y-1.5 max-w-md">
        <h3 className="text-base font-semibold text-[#1F2937]">{title}</h3>
        <p className="text-sm text-[#6B7280]">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </Card>
  );
}
