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
import { fetchMyLinkedChildren } from "@/services/daily-diary.service";
import type {
  AttendanceRecordItem,
  AttendanceSummaryData,
} from "@/types/attendance.types";
import type { LinkedChildSummary } from "@/types/daily-diary.types";

export default function ParentAttendancePage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [children, setChildren] = useState<LinkedChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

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

    if (user.role !== USER_ROLES.PARENT) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const linkedChildren = await fetchMyLinkedChildren();
        if (cancelled) {
          return;
        }
        setChildren(linkedChildren);

        const activeChildId =
          selectedChildId || linkedChildren[0]?.student.id || "";
        if (!selectedChildId && activeChildId) {
          setSelectedChildId(activeChildId);
        }

        if (activeChildId) {
          const [listRes, summaryRes] = await Promise.all([
            fetchAttendanceRecords({
              studentId: activeChildId,
              date: filterDate || undefined,
              page,
              limit: 20,
            }),
            fetchAttendanceSummary({
              studentId: activeChildId,
            }),
          ]);
          if (!cancelled) {
            setRecords(listRes.items);
            setTotalPages(listRes.pagination.totalPages);
            setSummary(summaryRes);
          }
        } else {
          setRecords([]);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load child attendance."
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
  }, [isPending, user, router, selectedChildId, filterDate, page]);

  if (isPending || !user || user.role !== USER_ROLES.PARENT) {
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
          title="Child Attendance"
          description="Monitor attendance history and monthly summaries for your linked children."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Parent", href: "/dashboard/parent" },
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

        {children.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedChildId}
              onChange={(e) => {
                setSelectedChildId(e.target.value);
                setPage(1);
              }}
              aria-label="Select linked child"
              className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              {children.map((child) => (
                <option key={child.student.id} value={child.student.id}>
                  {child.student.name} ({child.relation})
                </option>
              ))}
            </select>

            <Input
              type="date"
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by date"
              className="sm:w-48"
            />

            {filterDate && (
              <Button
                variant="outline"
                onClick={() => {
                  setFilterDate("");
                  setPage(1);
                }}
              >
                Clear Date
              </Button>
            )}
          </div>
        )}

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : children.length === 0 ? (
          <EmptyState
            title="No linked children found"
            description="Ask your school administrator to link your parent account to your child's student account."
          />
        ) : (
          <>
            <AttendanceSummaryCards summary={summary} />

            {records.length === 0 ? (
              <EmptyState
                title="No attendance records found"
                description="No attendance records are available for the selected child and date."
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
          </>
        )}
      </div>
    </DashboardShell>
  );
}
