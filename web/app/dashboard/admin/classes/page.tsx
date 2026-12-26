"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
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
import {
  createClassRecord,
  deleteClassRecord,
  fetchClasses,
  updateClassRecord,
} from "@/services/class.service";
import {
  type DirectoryUserItem,
  fetchUsersByRole,
} from "@/services/parent-student.service";
import type { ClassStatus, SchoolClassItem } from "@/types/class.types";

interface ClassFormState {
  name: string;
  section: string;
  academicYear: string;
  classTeacherId: string;
  status: ClassStatus;
}

const INITIAL_FORM: ClassFormState = {
  name: "",
  section: "",
  academicYear: "2026",
  classTeacherId: "",
  status: "active",
};

export default function AdminClassesPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [teachers, setTeachers] = useState<DirectoryUserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ClassStatus>("all");

  const [showForm, setShowForm] = useState(false);
  const [editingClass, setEditingClass] = useState<SchoolClassItem | null>(
    null
  );
  const [form, setForm] = useState<ClassFormState>(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SchoolClassItem | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const loadClasses = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchClasses();
      setClasses(data);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Failed to load classes."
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
        const [data, teacherList] = await Promise.all([
          fetchClasses(),
          fetchUsersByRole(USER_ROLES.TEACHER),
        ]);
        if (!cancelled) {
          setClasses(data);
          setTeachers(teacherList);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError ? error.message : "Failed to load classes."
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
  }, [isPending, user, router]);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classes.filter((cls) => {
      const matchesStatus =
        statusFilter === "all" || cls.status === statusFilter;
      const matchesQuery =
        !q ||
        cls.name.toLowerCase().includes(q) ||
        cls.section.toLowerCase().includes(q) ||
        cls.academicYear.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [classes, searchQuery, statusFilter]);

  function openCreateForm() {
    setEditingClass(null);
    setForm(INITIAL_FORM);
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function openEditForm(cls: SchoolClassItem) {
    setEditingClass(cls);
    setForm({
      name: cls.name,
      section: cls.section,
      academicYear: cls.academicYear,
      classTeacherId: cls.classTeacherId ?? "",
      status: cls.status,
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingClass(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!form.name.trim() || !form.section.trim() || !form.academicYear.trim()) {
      setErrorMessage("Class name, section, and academic year are required.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingClass) {
        await updateClassRecord(editingClass.id, {
          name: form.name.trim(),
          section: form.section.trim(),
          academicYear: form.academicYear.trim(),
          classTeacherId: form.classTeacherId.trim() || null,
          status: form.status,
        });
        setSuccessMessage("Class updated successfully.");
      } else {
        await createClassRecord({
          name: form.name.trim(),
          section: form.section.trim(),
          academicYear: form.academicYear.trim(),
          classTeacherId: form.classTeacherId.trim() || undefined,
          status: form.status,
        });
        setSuccessMessage("Class created successfully.");
      }

      closeForm();
      await loadClasses();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Failed to save class."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await deleteClassRecord(deleteTarget.id);
      setSuccessMessage(
        `Class "${deleteTarget.name} (${deleteTarget.section})" deleted.`
      );
      setDeleteTarget(null);
      await loadClasses();
    } catch (error: unknown) {
      setDeleteTarget(null);
      setErrorMessage(
        error instanceof ApiError ? error.message : "Failed to delete class."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (isPending || !user || user.role !== USER_ROLES.ADMIN) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  const activeCount = classes.filter((c) => c.status === "active").length;
  const inactiveCount = classes.length - activeCount;

  return (
    <DashboardShell user={user} sectionLabel="Classes">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="Class Management"
          description="Create, update, and organize school classes, sections, and academic years."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Admin", href: "/dashboard/admin" },
            { label: "Classes" },
          ]}
          action={
            <Button variant="primary" size="md" onClick={openCreateForm}>
              <Plus className="w-4 h-4" />
              Add Class
            </Button>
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
            label="Total Classes"
            value={`${classes.length}`}
            icon={<BookOpen className="w-5 h-5" />}
          />
          <StatCard
            label="Active Classes"
            value={`${activeCount}`}
            icon={<CheckCircle2 className="w-5 h-5 text-[#16A34A]" />}
          />
          <StatCard
            label="Inactive Classes"
            value={`${inactiveCount}`}
            icon={<BookOpen className="w-5 h-5 text-[#6B7280]" />}
          />
        </div>

        {showForm && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>
                {editingClass ? "Edit Class" : "Create New Class"}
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
                    Class Name *
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Class 5"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Section *
                  </label>
                  <Input
                    value={form.section}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, section: e.target.value }))
                    }
                    placeholder="e.g. A"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Academic Year *
                  </label>
                  <Input
                    value={form.academicYear}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        academicYear: e.target.value,
                      }))
                    }
                    placeholder="e.g. 2026"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Class Teacher (optional)
                  </label>
                  <select
                    value={form.classTeacherId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        classTeacherId: e.target.value,
                      }))
                    }
                    className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    <option value="">Unassigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as ClassStatus,
                      }))
                    }
                    className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={closeForm}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isSaving}>
                    {isSaving
                      ? "Saving..."
                      : editingClass
                        ? "Save Changes"
                        : "Create Class"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search classes by name, section, or academic year..."
          filterSlot={
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | ClassStatus)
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
        ) : filteredClasses.length === 0 ? (
          <EmptyState
            title="No classes found"
            description="Create your first school class or adjust your search filters."
            action={
              <Button variant="primary" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                Add Class
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Academic Year</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClasses.map((cls) => (
                <TableRow key={cls.id}>
                  <TableCell className="font-semibold">{cls.name}</TableCell>
                  <TableCell>{cls.section}</TableCell>
                  <TableCell>{cls.academicYear}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        cls.status === "active" ? "success" : "neutral"
                      }
                    >
                      {cls.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditForm(cls)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteTarget(cls)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <ConfirmDialog
          open={deleteTarget !== null}
          title="Delete Class"
          description={
            deleteTarget
              ? `Are you sure you want to delete "${deleteTarget.name} (${deleteTarget.section})"? Classes with assigned students cannot be deleted.`
              : ""
          }
          confirmLabel="Delete"
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </DashboardShell>
  );
}
