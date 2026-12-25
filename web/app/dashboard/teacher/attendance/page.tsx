"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCheck,
  CheckCircle2,
  Pencil,
  Send,
  Users,
  X,
} from "lucide-react";
import { AttendanceStatusBadge } from "@/components/attendance/AttendanceStatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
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
  fetchStudentsByClass,
  submitClassAttendanceRecords,
  updateAttendanceRecord,
} from "@/services/attendance.service";
import { fetchMyTeacherClasses } from "@/services/daily-diary.service";
import {
  ATTENDANCE_STATUSES,
  type AttendanceRecordItem,
  type AttendanceStatus,
} from "@/types/attendance.types";
import type { SchoolClassItem } from "@/types/class.types";
import type { StudentItem } from "@/types/student.types";

interface DraftEntry {
  status: AttendanceStatus;
  remarks: string;
}

export default function TeacherAttendancePage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [submittedRecords, setSubmittedRecords] = useState<
    AttendanceRecordItem[]
  >([]);
  const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [editingRecord, setEditingRecord] =
    useState<AttendanceRecordItem | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>("present");
  const [editRemarks, setEditRemarks] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const loadClassAndAttendance = useCallback(
    async (classId: string, date: string) => {
      if (!classId || !date) {
        return;
      }
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [classStudents, existingAttendance] = await Promise.all([
          fetchStudentsByClass(classId),
          fetchAttendanceRecords({ classId, date, limit: 100 }),
        ]);

        setStudents(classStudents);
        setSubmittedRecords(existingAttendance.items);

        const initialDrafts: Record<string, DraftEntry> = {};
        for (const stu of classStudents) {
          initialDrafts[stu.id] = { status: "present", remarks: "" };
        }
        setDrafts(initialDrafts);
      } catch (error: unknown) {
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Failed to load class attendance."
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== USER_ROLES.TEACHER) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function loadClasses() {
      try {
        const teacherClasses = await fetchMyTeacherClasses();
        if (cancelled) {
          return;
        }
        setClasses(teacherClasses);
        setSelectedClassId((prev) => prev || teacherClasses[0]?.id || "");
        setSelectedDate(
          (prev) => prev || new Date().toISOString().slice(0, 10)
        );
        if (teacherClasses.length === 0) {
          setIsLoading(false);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load assigned classes."
          );
          setIsLoading(false);
        }
      }
    }

    void loadClasses();
    return () => {
      cancelled = true;
    };
  }, [isPending, user, router]);

  useEffect(() => {
    if (
      isPending ||
      !user ||
      user.role !== USER_ROLES.TEACHER ||
      !selectedClassId ||
      !selectedDate
    ) {
      return;
    }

    let cancelled = false;
    async function loadRoster() {
      try {
        const [classStudents, existingAttendance] = await Promise.all([
          fetchStudentsByClass(selectedClassId),
          fetchAttendanceRecords({
            classId: selectedClassId,
            date: selectedDate,
            limit: 100,
          }),
        ]);
        if (!cancelled) {
          setStudents(classStudents);
          setSubmittedRecords(existingAttendance.items);
          const initialDrafts: Record<string, DraftEntry> = {};
          for (const stu of classStudents) {
            initialDrafts[stu.id] = { status: "present", remarks: "" };
          }
          setDrafts(initialDrafts);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load attendance workspace."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadRoster();
    return () => {
      cancelled = true;
    };
  }, [isPending, user, selectedClassId, selectedDate]);

  const draftSummary = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    for (const stu of students) {
      const status = drafts[stu.id]?.status ?? "present";
      if (status === "present") present += 1;
      else if (status === "absent") absent += 1;
      else if (status === "late") late += 1;
      else if (status === "excused") excused += 1;
    }
    return {
      total: students.length,
      present,
      absent,
      late,
      excused,
    };
  }, [students, drafts]);

  function markAllPresent() {
    setDrafts((prev) => {
      const next: Record<string, DraftEntry> = {};
      for (const stu of students) {
        next[stu.id] = {
          status: "present",
          remarks: prev[stu.id]?.remarks ?? "",
        };
      }
      return next;
    });
  }

  function updateDraftStatus(studentId: string, status: AttendanceStatus) {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        status,
        remarks: prev[studentId]?.remarks ?? "",
      },
    }));
  }

  function updateDraftRemarks(studentId: string, remarks: string) {
    setDrafts((prev) => ({
      ...prev,
      [studentId]: {
        status: prev[studentId]?.status ?? "present",
        remarks,
      },
    }));
  }

  async function handleConfirmSubmit() {
    if (!selectedClassId || !selectedDate || students.length === 0) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await submitClassAttendanceRecords({
        classId: selectedClassId,
        attendanceDate: selectedDate,
        entries: students.map((stu) => ({
          studentId: stu.id,
          status: drafts[stu.id]?.status ?? "present",
          remarks: drafts[stu.id]?.remarks.trim() || undefined,
        })),
      });

      setConfirmOpen(false);
      setSuccessMessage("Attendance submitted successfully.");
      await loadClassAndAttendance(selectedClassId, selectedDate);
    } catch (error: unknown) {
      setConfirmOpen(false);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to submit attendance."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function openEditRecord(record: AttendanceRecordItem) {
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
      await loadClassAndAttendance(selectedClassId, selectedDate);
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

  if (isPending || !user || user.role !== USER_ROLES.TEACHER) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  const alreadySubmitted = submittedRecords.length > 0;

  return (
    <DashboardShell user={user} sectionLabel="Attendance">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="Class Attendance"
          description="Take daily attendance for your assigned classes or review previously submitted records."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Teacher", href: "/dashboard/teacher" },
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

        {classes.length > 0 && (
          <Card className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="flex-1 space-y-1.5">
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Assigned Class
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  aria-label="Select assigned class"
                  className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} — Section {cls.section} ({cls.academicYear})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:w-52 space-y-1.5">
                <label className="block text-xs font-semibold text-[#1F2937]">
                  Attendance Date
                </label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  aria-label="Attendance Date"
                />
              </div>
            </div>
          </Card>
        )}

        {editingRecord && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>
                Update Attendance — {editingRecord.studentName}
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
                      <option key={st} value={st} className="capitalize">
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Remarks (optional)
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
                    {isUpdating ? "Updating..." : "Save Update"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : classes.length === 0 ? (
          <EmptyState
            title="No assigned classes"
            description="An administrator must assign you as a class teacher before you can take attendance."
          />
        ) : students.length === 0 ? (
          <EmptyState
            title="No active students in this class"
            description="There are currently no active students enrolled in the selected class."
          />
        ) : alreadySubmitted ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#FEF9C3] border border-[#FDE68A] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#1F2937]">
                  Attendance already submitted for {selectedDate}
                </p>
                <p className="text-xs text-[#6B7280]">
                  Duplicate submissions are blocked. Use Edit to update an
                  individual student record.
                </p>
              </div>
              <StatCard
                label="Submitted Records"
                value={`${submittedRecords.length}`}
                icon={<Users className="w-5 h-5" />}
              />
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Roll</TableHead>
                  <TableHead>Admission ID</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submittedRecords.map((rec) => (
                  <TableRow key={rec.id}>
                    <TableCell>#{rec.rollNumber}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {rec.admissionId}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {rec.studentName}
                    </TableCell>
                    <TableCell>
                      <AttendanceStatusBadge status={rec.status} />
                    </TableCell>
                    <TableCell className="text-[#6B7280]">
                      {rec.remarks || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditRecord(rec)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-[#6B7280]">
                Total Students:{" "}
                <span className="font-semibold text-[#1F2937]">
                  {draftSummary.total}
                </span>{" "}
                &bull; Present:{" "}
                <span className="font-semibold text-[#16A34A]">
                  {draftSummary.present}
                </span>{" "}
                &bull; Absent:{" "}
                <span className="font-semibold text-[#DC2626]">
                  {draftSummary.absent}
                </span>{" "}
                &bull; Late:{" "}
                <span className="font-semibold text-[#F59E0B]">
                  {draftSummary.late}
                </span>{" "}
                &bull; Excused:{" "}
                <span className="font-semibold text-[#2563EB]">
                  {draftSummary.excused}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={markAllPresent}
                >
                  <CheckCheck className="w-4 h-4" />
                  Mark All Present
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setConfirmOpen(true)}
                >
                  <Send className="w-4 h-4" />
                  Submit Attendance
                </Button>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Roll</TableHead>
                  <TableHead>Admission ID</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((stu) => {
                  const currentStatus = drafts[stu.id]?.status ?? "present";
                  const currentRemarks = drafts[stu.id]?.remarks ?? "";
                  return (
                    <TableRow key={stu.id}>
                      <TableCell>#{stu.rollNumber}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {stu.studentId}
                      </TableCell>
                      <TableCell className="font-semibold">{stu.name}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">
                          {ATTENDANCE_STATUSES.map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => updateDraftStatus(stu.id, st)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                                currentStatus === st
                                  ? "bg-[#FACC15] text-[#1F2937] border-[#EAB308]"
                                  : "bg-white text-[#6B7280] border-amber-200 hover:bg-[#FEF9C3]"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          value={currentRemarks}
                          onChange={(e) =>
                            updateDraftRemarks(stu.id, e.target.value)
                          }
                          placeholder="Optional note"
                          className="h-9 min-w-[160px]"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        <ConfirmDialog
          open={confirmOpen}
          title="Confirm Attendance Submission"
          description={`Submit attendance for ${selectedDate}? Total: ${draftSummary.total} | Present: ${draftSummary.present} | Absent: ${draftSummary.absent} | Late: ${draftSummary.late} | Excused: ${draftSummary.excused}.`}
          confirmLabel="Confirm & Submit"
          isLoading={isSubmitting}
          onConfirm={handleConfirmSubmit}
          onCancel={() => setConfirmOpen(false)}
        />
      </div>
    </DashboardShell>
  );
}
