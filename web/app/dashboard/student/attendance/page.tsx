"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AttendanceStatusBadge } from "@/components/attendance/AttendanceStatusBadge";
import { AttendanceSummaryCards } from "@/components/attendance/AttendanceSummaryCards";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import {
  fetchAttendanceRecords,
  fetchAttendanceSummary,
} from "@/services/attendance.service";
import type {
  AttendanceRecordItem,
  AttendanceSummaryData,
} from "@/types/attendance.types";

export default function StudentAttendancePage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [records, setRecords] = useState<AttendanceRecordItem[]>([]);
  const [summary, setSummary] = useState<AttendanceSummaryData>({
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    attendancePercentage: 0,
    monthlyBreakdown: [],
  });
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== USER_ROLES.STUDENT) {
      router.replace(getDashboardPathForRole(user.role, user.status));
      return;
    }

    if (user.status !== "active") {
      router.replace("/dashboard/student/pending-approval");
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [listRes, summaryRes] = await Promise.all([
          fetchAttendanceRecords({
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 20,
          }),
          fetchAttendanceSummary({
            startDate: startDate || undefined,
            endDate: endDate || undefined,
          }),
        ]);

        if (!cancelled) {
          setRecords(listRes.items);
          setTotalPages(listRes.pagination.totalPages);
          setSummary(summaryRes);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load your attendance."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [isPending, user, router, startDate, endDate, page]);

  if (isPending || !user || user.role !== USER_ROLES.STUDENT) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="Attendance">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="My Attendance"
          description="Track your attendance history, rate, and monthly breakdown."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Student", href: "/dashboard/student" },
            { label: "Attendance" },
          ]}
        />

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#DC2626]"
          >
            {errorMessage}
          </div>
        )}

        <AttendanceSummaryCards summary={summary} />

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#1F2937]">
              From Date
            </label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-44"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#1F2937]">
              To Date
            </label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-44"
            />
          </div>
          {(startDate || endDate) && (
            <Button
              variant="outline"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setPage(1);
              }}
            >
              Clear Dates
            </Button>
          )}
        </div>

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : records.length === 0 ? (
          <EmptyState
            title="No attendance records found"
            description="No attendance records have been recorded for your account in the selected date range."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Recorded By</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((rec) => (
                  <TableRow key={rec.id}>
                    <TableCell className="font-semibold">
                      {rec.attendanceDate}
                    </TableCell>
                    <TableCell>
                      {rec.className} ({rec.classSection})
                    </TableCell>
                    <TableCell>
                      <AttendanceStatusBadge status={rec.status} />
                    </TableCell>
                    <TableCell>{rec.recordedByName}</TableCell>
                    <TableCell className="text-[#6B7280]">
                      {rec.remarks || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <PaginationControls
              page={page}
              totalPages={totalPages}
              onPageChange={(next) => setPage(next)}
            />
          </>
        )}
      </div>
    </DashboardShell>
  );
}
