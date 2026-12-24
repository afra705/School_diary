import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface LoadingStateProps {
  message?: string;
  variant?: "page" | "cards";
}

export function LoadingState({
  message = "Loading...",
  variant = "page",
}: LoadingStateProps) {
  if (variant === "cards") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="p-5 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-36" />
        </Card>
        <Card className="p-5 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-36" />
        </Card>
        <Card className="p-5 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-36" />
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <div className="inline-flex items-center gap-2.5 rounded-xl bg-white border border-[#FDE68A] px-4 py-2.5 shadow-sm text-sm font-medium text-[#1F2937]">
        <Loader2 className="w-4 h-4 animate-spin text-[#F59E0B]" />
        <span>{message}</span>
      </div>
    </div>
  );
}
