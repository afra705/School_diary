import { Card } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string;
  helper?: string;
  icon: React.ReactNode;
}

export function StatCard({ label, value, helper, icon }: StatCardProps) {
  return (
    <Card className="p-5 flex items-start justify-between gap-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
          {label}
        </p>
        <p className="text-2xl font-bold text-[#1F2937]">{value}</p>
        {helper && <p className="text-xs text-[#6B7280]">{helper}</p>}
      </div>
      <div className="w-11 h-11 rounded-xl bg-[#FEF9C3] border border-[#FDE68A] text-[#1F2937] flex items-center justify-center shrink-0">
        {icon}
      </div>
    </Card>
  );
}
