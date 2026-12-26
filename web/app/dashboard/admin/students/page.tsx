"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  Pencil,
  Plus,
  UserX,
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
import { fetchClasses } from "@/services/class.service";
import {
  createStudentRecord,
  deactivateStudentRecord,
  fetchStudents,
  updateStudentRecord,
} from "@/services/student.service";
import type { SchoolClassItem } from "@/types/class.types";
import type {
  PaginationMeta,
  StudentGender,
  StudentItem,
  StudentStatus,
} from "@/types/student.types";

interface StudentFormState {
  name: string;
  email: string;
  password: string;
  studentId: string;
  dateOfBirth: string;
  gender: StudentGender;
  classId: string;
  rollNumber: string;
  address: string;
  admissionDate: string;
  status: StudentStatus;
}

const INITIAL_FORM: StudentFormState = {
  name: "",
  email: "",
  password: "",
  studentId: "",
  dateOfBirth: "",
  gender: "male",
  classId: "",
  rollNumber: "",
  address: "",
  admissionDate: "",
  status: "active",
};

function toDateInputValue(isoDate: string): string {
  return isoDate ? isoDate.slice(0, 10) : "";
}

export default function AdminStudentsPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | StudentStatus>(
    "all"
  );

  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(
    null
  );
  const [form, setForm] = useState<StudentFormState>(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const [deactivateTarget, setDeactivateTarget] =
    useState<StudentItem | null>(null);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const loadData = useCallback(async (targetPage: number) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [studentsResult, classesList] = await Promise.all([
        fetchStudents(targetPage, 10),
        fetchClasses(),
      ]);
      setStudents(studentsResult.items);
      setPagination(studentsResult.pagination);
      setClasses(classesList);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Failed to load students."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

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
        const [studentsResult, classesList] = await Promise.all([
          fetchStudents(page, 10),
          fetchClasses(),
        ]);
        if (!cancelled) {
          setStudents(studentsResult.items);
          setPagination(studentsResult.pagination);
          setClasses(classesList);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load students."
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
  }, [isPending, user, router, page]);

  const activeClasses = useMemo(
    () => classes.filter((cls) => cls.status === "active"),
    [classes]
  );

  const classMap = useMemo(() => {
    const map = new Map<string, SchoolClassItem>();
    for (const cls of classes) {
      map.set(cls.id, cls);
    }
    return map;
  }, [classes]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((stu) => {
      const matchesStatus =
        statusFilter === "all" || stu.status === statusFilter;
      const matchesQuery =
        !q ||
        stu.name.toLowerCase().includes(q) ||
        stu.studentId.toLowerCase().includes(q) ||
        String(stu.rollNumber).includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [students, searchQuery, statusFilter]);

  function openCreateForm() {
    setEditingStudent(null);
    setForm({
      ...INITIAL_FORM,
      classId: activeClasses[0]?.id ?? "",
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function openEditForm(stu: StudentItem) {
    setEditingStudent(stu);
    setForm({
      name: stu.name,
      email: "",
      password: "",
      studentId: stu.studentId,
      dateOfBirth: toDateInputValue(stu.dateOfBirth),
      gender: stu.gender,
      classId: stu.classId,
      rollNumber: String(stu.rollNumber),
      address: stu.address ?? "",
      admissionDate: toDateInputValue(stu.admissionDate),
      status: stu.status,
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingStudent(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsedRoll = Number(form.rollNumber);
    if (!Number.isInteger(parsedRoll) || parsedRoll <= 0) {
      setErrorMessage("Roll number must be a positive integer.");
      return;
    }

    if (!form.name.trim() || !form.dateOfBirth || !form.classId) {
      setErrorMessage("Name, date of birth, and class are required.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingStudent) {
        await updateStudentRecord(editingStudent.id, {
          name: form.name.trim(),
          dateOfBirth: form.dateOfBirth,
          gender: form.gender,
          classId: form.classId,
          rollNumber: parsedRoll,
          address: form.address.trim() || undefined,
          admissionDate: form.admissionDate || undefined,
          status: form.status,
        });
        setSuccessMessage("Student profile updated successfully.");
      } else {
        if (!form.email.trim() || form.password.length < 8 || !form.studentId.trim()) {
          setErrorMessage(
            "Email, password (min 8 chars), and student admission ID are required."
          );
          setIsSaving(false);
          return;
        }

        await createStudentRecord({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          studentId: form.studentId.trim(),
          dateOfBirth: form.dateOfBirth,
          gender: form.gender,
          classId: form.classId,
          rollNumber: parsedRoll,
          address: form.address.trim() || undefined,
          admissionDate: form.admissionDate || undefined,
        });
        setSuccessMessage("Student account and profile created successfully.");
      }

      closeForm();
      await loadData(page);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Failed to save student."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDeactivate() {
    if (!deactivateTarget) {
      return;
    }

    setIsDeactivating(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await deactivateStudentRecord(deactivateTarget.id);
      setSuccessMessage(
        `Student "${deactivateTarget.name}" has been deactivated.`
      );
      setDeactivateTarget(null);
      await loadData(page);
    } catch (error: unknown) {
      setDeactivateTarget(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to deactivate student."
      );
    } finally {
      setIsDeactivating(false);
    }
  }

  if (isPending || !user || user.role !== USER_ROLES.ADMIN) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  const activeOnPage = students.filter((s) => s.status === "active").length;

  return (
    <DashboardShell user={user} sectionLabel="Students">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="Student Management"
          description="Create student accounts, assign classes, and manage student profiles."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Admin", href: "/dashboard/admin" },
            { label: "Students" },
          ]}
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/admin/students/pending">
                <Button variant="outline" size="md">
                  <Clock className="w-4 h-4 text-[#F59E0B]" />
                  Pending Approvals
                </Button>
              </Link>
              <Button variant="primary" size="md" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                Add Student
              </Button>
            </div>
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Total Students"
            value={`${pagination.total}`}
            icon={<GraduationCap className="w-5 h-5" />}
          />
          <StatCard
            label="Active (This Page)"
            value={`${activeOnPage}`}
            icon={<CheckCircle2 className="w-5 h-5 text-[#16A34A]" />}
          />
          <StatCard
            label="Active Classes"
            value={`${activeClasses.length}`}
            icon={<GraduationCap className="w-5 h-5 text-[#F59E0B]" />}
          />
        </div>

        {showForm && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>
                {editingStudent ? "Edit Student Profile" : "Add New Student"}
              </CardTitle>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Close form"
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3]"
              >
                <X className="w-4 h-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Full Name *
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Student full name"
                    required
                  />
                </div>

                {!editingStudent && (
                  <>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        Email Address *
                      </label>
                      <Input
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }))
                        }
                        placeholder="student@school.edu"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        Initial Password (min 8) *
                      </label>
                      <Input
                        type="password"
                        value={form.password}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            password: e.target.value,
                          }))
                        }
                        placeholder="Minimum 8 characters"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        Admission ID *
                      </label>
                      <Input
                        value={form.studentId}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            studentId: e.target.value,
                          }))
                        }
                        placeholder="e.g. STD-2026-001"
                        required
                      />
                    </div>
                  </>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Date of Birth *
                  </label>
                  <Input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        dateOfBirth: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Gender *
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        gender: e.target.value as StudentGender,
                      }))
                    }
                    className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Assigned Class *
                  </label>
                  <select
                    value={form.classId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, classId: e.target.value }))
                    }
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
                    value={form.rollNumber}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        rollNumber: e.target.value,
                      }))
                    }
                    placeholder="e.g. 1"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Address (optional)
                  </label>
                  <Input
                    value={form.address}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    placeholder="Student address"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Admission Date (optional)
                  </label>
                  <Input
                    type="date"
                    value={form.admissionDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        admissionDate: e.target.value,
                      }))
                    }
                  />
                </div>

                {editingStudent && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Status
                    </label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          status: e.target.value as StudentStatus,
                        }))
                      }
                      className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                )}

                <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={closeForm}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isSaving}>
                    {isSaving
                      ? "Saving..."
                      : editingStudent
                        ? "Save Changes"
                        : "Create Student"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search students by name, admission ID, or roll number..."
          filterSlot={
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | StudentStatus)
              }
              aria-label="Filter by status"
              className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          }
        />

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : filteredStudents.length === 0 ? (
          <EmptyState
            title="No students found"
            description="Create a student profile or adjust your search filters."
            action={
              <Button variant="primary" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                Add Student
              </Button>
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admission ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Roll</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((stu) => {
                  const cls = classMap.get(stu.classId);
                  return (
                    <TableRow key={stu.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {stu.studentId}
                      </TableCell>
                      <TableCell className="font-semibold">
                        {stu.name}
                      </TableCell>
                      <TableCell>
                        {cls
                          ? `${cls.name} (${cls.section})`
                          : "Unresolved Class"}
                      </TableCell>
                      <TableCell>#{stu.rollNumber}</TableCell>
                      <TableCell className="capitalize">{stu.gender}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            stu.status === "active" ? "success" : "neutral"
                          }
                        >
                          {stu.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditForm(stu)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                          {stu.status === "active" && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setDeactivateTarget(stu)}
                            >
                              <UserX className="w-3.5 h-3.5" />
                              Deactivate
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <PaginationControls
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={(next) => setPage(next)}
            />
          </>
        )}

        <ConfirmDialog
          open={deactivateTarget !== null}
          title="Deactivate Student"
          description={
            deactivateTarget
              ? `Are you sure you want to deactivate "${deactivateTarget.name}" (${deactivateTarget.studentId})? The record will be preserved as inactive.`
              : ""
          }
          confirmLabel="Deactivate"
          isLoading={isDeactivating}
          onConfirm={handleConfirmDeactivate}
          onCancel={() => setDeactivateTarget(null)}
        />
      </div>
    </DashboardShell>
  );
}
