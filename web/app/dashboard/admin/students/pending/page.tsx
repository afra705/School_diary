"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  GraduationCap,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { SearchBar } from "@/components/shared/SearchBar";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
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
import { fetchClasses } from "@/services/class.service";
import {
  type DirectoryUserItem,
  fetchUsersByRole,
} from "@/services/parent-student.service";
import {
  approveStudentRecord,
  assignStudentAcademicRecord,
  fetchPendingStudents,
} from "@/services/student.service";
import type { SchoolClassItem } from "@/types/class.types";
import type { PendingStudentItem } from "@/types/student.types";

export default function AdminPendingStudentsPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [pendingStudents, setPendingStudents] = useState<PendingStudentItem[]>(
    []
  );
  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [parents, setParents] = useState<DirectoryUserItem[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPending, setTotalPending] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [assignTarget, setAssignTarget] = useState<PendingStudentItem | null>(
    null
  );
  const [studentIdInput, setStudentIdInput] = useState("");
  const [classIdInput, setClassIdInput] = useState("");
  const [rollInput, setRollInput] = useState("");
  const [parentIdInput, setParentIdInput] = useState("");
  const [relationInput, setRelationInput] = useState<
    "Father" | "Mother" | "Guardian"
  >("Father");
  const [isAssigning, setIsAssigning] = useState(false);

  const [approveTarget, setApproveTarget] = useState<PendingStudentItem | null>(
    null
  );
  const [isApproving, setIsApproving] = useState(false);

  const reloadPending = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [pendingRes, classList, parentList] = await Promise.all([
        fetchPendingStudents(page, 10, searchQuery),
        fetchClasses(),
        fetchUsersByRole(USER_ROLES.PARENT),
      ]);
      setPendingStudents(pendingRes.items);
      setTotalPages(pendingRes.pagination.totalPages);
      setTotalPending(pendingRes.pagination.total);
      setClasses(classList);
      setParents(parentList);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to load pending students."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, searchQuery]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== USER_ROLES.ADMIN) {
      router.replace(getDashboardPathForRole(user.role, user.status));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [pendingRes, classList, parentList] = await Promise.all([
          fetchPendingStudents(page, 10, searchQuery),
          fetchClasses(),
          fetchUsersByRole(USER_ROLES.PARENT),
        ]);
        if (!cancelled) {
          setPendingStudents(pendingRes.items);
          setTotalPages(pendingRes.pagination.totalPages);
          setTotalPending(pendingRes.pagination.total);
          setClasses(classList);
          setParents(parentList);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load pending students."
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
  }, [isPending, user, router, page, searchQuery]);

  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === "active"),
    [classes]
  );

  const selectedClass = useMemo(
    () => activeClasses.find((c) => c.id === classIdInput) ?? null,
    [activeClasses, classIdInput]
  );

  function generateUniqueStudentId() {
    const year = selectedClass?.academicYear || "2026";
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    setStudentIdInput(`STD-${year}-${randomSuffix}`);
  }

  function openAssignModal(stu: PendingStudentItem) {
    setAssignTarget(stu);
    setStudentIdInput(stu.studentId ?? "");
    setClassIdInput(stu.classId ?? activeClasses[0]?.id ?? "");
    setRollInput(stu.rollNumber ? String(stu.rollNumber) : "");
    setParentIdInput("");
    setRelationInput("Father");
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleAssignSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assignTarget) {
      return;
    }

    const parsedRoll = Number(rollInput);
    if (!studentIdInput.trim() || !classIdInput || !Number.isInteger(parsedRoll) || parsedRoll <= 0) {
      setErrorMessage(
        "Student ID, active Class, and a positive Roll Number are required."
      );
      return;
    }

    setIsAssigning(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await assignStudentAcademicRecord(assignTarget.userId, {
        studentId: studentIdInput.trim(),
        classId: classIdInput,
        rollNumber: parsedRoll,
        parentId: parentIdInput || undefined,
        relation: parentIdInput ? relationInput : undefined,
      });
      setSuccessMessage(
        `Academic assignment saved for ${assignTarget.name}. You can now approve the account.`
      );
      setAssignTarget(null);
      await reloadPending();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to assign academic information."
      );
    } finally {
      setIsAssigning(false);
    }
  }

  async function handleConfirmApprove() {
    if (!approveTarget) {
      return;
    }

    setIsApproving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await approveStudentRecord(approveTarget.userId);
      setSuccessMessage(
        `${approveTarget.name} has been approved and activated.`
      );
      setApproveTarget(null);
      await reloadPending();
    } catch (error: unknown) {
      setApproveTarget(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to approve student."
      );
    } finally {
      setIsApproving(false);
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
    <DashboardShell user={user} sectionLabel="Pending Students">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="Pending Student Approvals"
          description="Assign Student ID, Class, Section, and Roll Number to registered students before activating their accounts."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Admin", href: "/dashboard/admin" },
            { label: "Students", href: "/dashboard/admin/students" },
            { label: "Pending Approvals" },
          ]}
          action={
            <Link href="/dashboard/admin/students">
              <Button variant="outline" size="md">
                <ArrowLeft className="w-4 h-4" />
                All Students
              </Button>
            </Link>
          }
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label="Pending Students"
            value={`${totalPending}`}
            helper="Awaiting academic assignment or approval"
            icon={<Clock className="w-5 h-5 text-[#F59E0B]" />}
          />
          <StatCard
            label="Active Classes"
            value={`${activeClasses.length}`}
            helper="Available for assignment"
            icon={<GraduationCap className="w-5 h-5" />}
          />
        </div>

        <SearchBar
          value={searchQuery}
          onChange={(val) => {
            setSearchQuery(val);
            setPage(1);
          }}
          placeholder="Search pending students by name or email..."
        />

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : pendingStudents.length === 0 ? (
          <EmptyState
            title="No pending students"
            description="All public student registrations have been processed."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead>Assignment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingStudents.map((stu) => (
                  <TableRow key={stu.userId}>
                    <TableCell className="font-semibold">{stu.name}</TableCell>
                    <TableCell>{stu.email}</TableCell>
                    <TableCell>
                      {new Date(stu.registeredAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {stu.hasAssignment ? (
                        <span className="text-xs font-medium text-[#1F2937]">
                          {stu.studentId} &bull; {stu.className} (
                          {stu.classSection}) &bull; #{stu.rollNumber}
                        </span>
                      ) : (
                        <span className="text-xs text-[#6B7280]">
                          Not assigned yet
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="primary">Pending</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openAssignModal(stu)}
                        >
                          {stu.hasAssignment ? "Edit Assignment" : "Assign"}
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={!stu.hasAssignment}
                          onClick={() => setApproveTarget(stu)}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Approve
                        </Button>
                      </div>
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

        {assignTarget && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4"
          >
            <div className="w-full max-w-lg rounded-3xl bg-white border border-[#FDE68A] p-6 shadow-lg space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1F2937]">
                    Academic Assignment — {assignTarget.name}
                  </h2>
                  <p className="text-xs text-[#6B7280]">{assignTarget.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAssignSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Student ID *
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={studentIdInput}
                      onChange={(e) => setStudentIdInput(e.target.value)}
                      placeholder="e.g. STD-2026-1001"
                      required
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={generateUniqueStudentId}
                    >
                      <Sparkles className="w-4 h-4" />
                      Generate
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Class *
                    </label>
                    <select
                      value={classIdInput}
                      onChange={(e) => setClassIdInput(e.target.value)}
                      required
                      className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                    >
                      <option value="">Select active class</option>
                      {activeClasses.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} — Section {cls.section} ({cls.academicYear})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Roll Number *
                    </label>
                    <Input
                      type="number"
                      min={1}
                      value={rollInput}
                      onChange={(e) => setRollInput(e.target.value)}
                      placeholder="e.g. 1"
                      required
                    />
                  </div>
                </div>

                {selectedClass && (
                  <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs text-[#1F2937] flex flex-wrap gap-4">
                    <span>
                      <strong>Section:</strong> {selectedClass.section}
                    </span>
                    <span>
                      <strong>Academic Year:</strong>{" "}
                      {selectedClass.academicYear}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Parent / Guardian (optional)
                    </label>
                    <select
                      value={parentIdInput}
                      onChange={(e) => setParentIdInput(e.target.value)}
                      className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                    >
                      <option value="">Link parent later</option>
                      {parents.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  {parentIdInput && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        Relation
                      </label>
                      <select
                        value={relationInput}
                        onChange={(e) =>
                          setRelationInput(
                            e.target.value as "Father" | "Mother" | "Guardian"
                          )
                        }
                        className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                      >
                        <option value="Father">Father</option>
                        <option value="Mother">Mother</option>
                        <option value="Guardian">Guardian</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAssignTarget(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isAssigning}>
                    {isAssigning ? "Saving..." : "Save Assignment"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={approveTarget !== null}
          title="Approve & Activate Student"
          description={
            approveTarget
              ? `Approve ${approveTarget.name} (${approveTarget.studentId}) for ${approveTarget.className} (${approveTarget.classSection}), Roll #${approveTarget.rollNumber}?`
              : ""
          }
          confirmLabel="Approve Student"
          isLoading={isApproving}
          onConfirm={handleConfirmApprove}
          onCancel={() => setApproveTarget(null)}
        />
      </div>
    </DashboardShell>
  );
}
