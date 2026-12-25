"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, X } from "lucide-react";
import { AttendanceStatusBadge } from "@/components/attendance/AttendanceStatusBadge";
import { AttendanceSummaryCards } from "@/components/attendance/AttendanceSummaryCards";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { SearchBar } from "@/components/shared/SearchBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  updateAttendanceRecord,
} from "@/services/attendance.service";
import { fetchClasses } from "@/services/class.service";
import {
  ATTENDANCE_STATUSES,
  type AttendanceRecordItem,
  type AttendanceStatus,
  type AttendanceSummaryData,
} from "@/types/attendance.types";
import type { SchoolClassItem } from "@/types/class.types";

export default function AdminAttendancePage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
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
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | AttendanceStatus>("");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [editingRecord, setEditingRecord] =
    useState<AttendanceRecordItem | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>("present");
  const [editRemarks, setEditRemarks] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const reloadAttendance = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [classList, listRes, summaryRes] = await Promise.all([
        fetchClasses(),
        fetchAttendanceRecords({
          classId: filterClassId || undefined,
          date: filterDate || undefined,
          status: filterStatus || undefined,
          search: searchQuery || undefined,
          page,
          limit: 20,
        }),
        fetchAttendanceSummary({
          classId: filterClassId || undefined,
          date: filterDate || undefined,
        }),
      ]);

      setClasses(classList);
      setRecords(listRes.items);
      setTotalPages(listRes.pagination.totalPages);
      setSummary(summaryRes);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to load attendance records."
      );
    } finally {
      setIsLoading(false);
    }
  }, [filterClassId, filterDate, filterStatus, searchQuery, page]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== USER_ROLES.ADMIN) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [classList, listRes, summaryRes] = await Promise.all([
          fetchClasses(),
          fetchAttendanceRecords({
            classId: filterClassId || undefined,
            date: filterDate || undefined,
            status: filterStatus || undefined,
            search: searchQuery || undefined,
            page,
            limit: 20,
          }),
          fetchAttendanceSummary({
            classId: filterClassId || undefined,
            date: filterDate || undefined,
          }),
        ]);

        if (!cancelled) {
          setClasses(classList);
          setRecords(listRes.items);
          setTotalPages(listRes.pagination.totalPages);
          setSummary(summaryRes);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load attendance records."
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
  }, [
    isPending,
    user,
    router,
    filterClassId,
    filterDate,
    filterStatus,
    searchQuery,
    page,
  ]);

  function openEdit(record: AttendanceRecordItem) {
    setEditingRecord(record);
    setEditStatus(record.status);
    setEditRemarks(record.remarks ?? "");
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingRecord) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await updateAttendanceRecord(editingRecord.id, {
        status: editStatus,
        remarks: editRemarks.trim(),
      });
      setEditingRecord(null);
      setSuccessMessage("Attendance record updated successfully.");
      await reloadAttendance();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to update attendance record."
      );
    } finally {
      setIsUpdating(false);
    }
  }

  if (isPending || !user || user.role !== USER_ROLES.ADMIN) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="Attendance">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="School Attendance Overview"
          description="Monitor, filter, and manage student attendance records across all classes."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Admin", href: "/dashboard/admin" },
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

        {successMessage && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-[#16A34A] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <AttendanceSummaryCards summary={summary} showMonthlyBreakdown={false} />

        {editingRecord && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>
                Edit Attendance — {editingRecord.studentName} (
                {editingRecord.attendanceDate})
              </CardTitle>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                aria-label="Close edit"
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3]"
              >
                <X className="w-4 h-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSaveEdit}
                className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
              >
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as AttendanceStatus)
                    }
                    className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    {ATTENDANCE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Remarks
                  </label>
                  <Input
                    value={editRemarks}
                    onChange={(e) => setEditRemarks(e.target.value)}
                    placeholder="Optional note"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingRecord(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isUpdating}>
                    {isUpdating ? "Saving..." : "Save Update"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <SearchBar
          value={searchQuery}
          onChange={(val) => {
            setSearchQuery(val);
            setPage(1);
          }}
          placeholder="Search student by name or admission ID..."
          filterSlot={
            <div className="flex flex-wrap gap-2">
              <select
                value={filterClassId}
                onChange={(e) => {
                  setFilterClassId(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by class"
                className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.section})
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as "" | AttendanceStatus);
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                <option value="">All Statuses</option>
                {ATTENDANCE_STATUSES.map((st) => (
                  <option key={st} value={st} className="capitalize">
                    {st}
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
                className="w-44"
              />
            </div>
          }
        />

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : records.length === 0 ? (
          <EmptyState
            title="No attendance records found"
            description="No attendance records match your current filters."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Roll</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Recorded By</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((rec) => (
                  <TableRow key={rec.id}>
                    <TableCell>{rec.attendanceDate}</TableCell>
                    <TableCell>
                      {rec.className} ({rec.classSection})
                    </TableCell>
                    <TableCell>#{rec.rollNumber}</TableCell>
                    <TableCell className="font-semibold">
                      {rec.studentName}
                    </TableCell>
                    <TableCell>
                      <AttendanceStatusBadge status={rec.status} />
                    </TableCell>
                    <TableCell>{rec.recordedByName}</TableCell>
                    <TableCell className="text-[#6B7280]">
                      {rec.remarks || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(rec)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </Button>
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
