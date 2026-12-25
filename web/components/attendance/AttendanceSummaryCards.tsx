import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  Percent,
  XCircle,
} from "lucide-react";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AttendanceSummaryData } from "@/types/attendance.types";

interface AttendanceSummaryCardsProps {
  summary: AttendanceSummaryData;
  showMonthlyBreakdown?: boolean;
}

export function AttendanceSummaryCards({
  summary,
  showMonthlyBreakdown = true,
}: AttendanceSummaryCardsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Total Days"
          value={`${summary.total}`}
          icon={<CalendarCheck className="w-5 h-5" />}
        />
        <StatCard
          label="Attendance"
          value={`${summary.attendancePercentage}%`}
          icon={<Percent className="w-5 h-5 text-[#16A34A]" />}
        />
        <StatCard
          label="Present"
          value={`${summary.present}`}
          icon={<CheckCircle2 className="w-5 h-5 text-[#16A34A]" />}
        />
        <StatCard
          label="Absent"
          value={`${summary.absent}`}
          icon={<XCircle className="w-5 h-5 text-[#DC2626]" />}
        />
        <StatCard
          label="Late"
          value={`${summary.late}`}
          icon={<Clock className="w-5 h-5 text-[#F59E0B]" />}
        />
        <StatCard
          label="Excused"
          value={`${summary.excused}`}
          icon={<FileCheck2 className="w-5 h-5 text-[#2563EB]" />}
        />
      </div>

      {showMonthlyBreakdown && summary.monthlyBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Monthly Attendance Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Month</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Present</TableHead>
                  <TableHead>Absent</TableHead>
                  <TableHead>Late</TableHead>
                  <TableHead>Excused</TableHead>
                  <TableHead>Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.monthlyBreakdown.map((row) => (
                  <TableRow key={row.month}>
                    <TableCell className="font-semibold">{row.month}</TableCell>
                    <TableCell>{row.total}</TableCell>
                    <TableCell className="text-[#16A34A] font-medium">
                      {row.present}
                    </TableCell>
                    <TableCell className="text-[#DC2626] font-medium">
                      {row.absent}
                    </TableCell>
                    <TableCell>{row.late}</TableCell>
                    <TableCell>{row.excused}</TableCell>
                    <TableCell className="font-semibold">
                      {row.percentage}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
