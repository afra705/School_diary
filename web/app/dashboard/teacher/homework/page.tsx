"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { HomeworkDetailDialog } from "@/components/homework/HomeworkDetailDialog";
import { HomeworkStatusBadge } from "@/components/homework/HomeworkStatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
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
import { fetchMyTeacherClasses } from "@/services/daily-diary.service";
import {
  createHomeworkRecord,
  deleteHomeworkRecord,
  fetchHomeworks,
  updateHomeworkRecord,
  updateHomeworkStatusRecord,
} from "@/services/homework.service";
import type { SchoolClassItem } from "@/types/class.types";
import type { HomeworkItem, HomeworkStatus } from "@/types/homework.types";

interface HomeworkFormState {
  title: string;
  subject: string;
  classId: string;
  assignedDate: string;
  dueDate: string;
  description: string;
}

const INITIAL_FORM: HomeworkFormState = {
  title: "",
  subject: "",
  classId: "",
  assignedDate: "",
  dueDate: "",
  description: "",
};

export default function TeacherHomeworkPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [filterClassId, setFilterClassId] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<HomeworkItem | null>(null);
  const [form, setForm] = useState<HomeworkFormState>(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const [viewingItem, setViewingItem] = useState<HomeworkItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HomeworkItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const reloadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [teacherClasses, listRes] = await Promise.all([
        fetchMyTeacherClasses(),
        fetchHomeworks({
          classId: filterClassId || undefined,
          limit: 50,
        }),
      ]);
      setClasses(teacherClasses);
      setHomeworks(listRes.items);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Failed to load homework."
      );
    } finally {
      setIsLoading(false);
    }
  }, [filterClassId]);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== USER_ROLES.TEACHER) {
      router.replace(getDashboardPathForRole(user.role, user.status));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [teacherClasses, listRes] = await Promise.all([
          fetchMyTeacherClasses(),
          fetchHomeworks({
            classId: filterClassId || undefined,
            limit: 50,
          }),
        ]);
        if (!cancelled) {
          setClasses(teacherClasses);
          setHomeworks(listRes.items);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load homework."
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
  }, [isPending, user, router, filterClassId]);

  function openCreateForm() {
    const todayStr = new Date().toISOString().slice(0, 10);
    setEditingItem(null);
    setForm({
      title: "",
      subject: "",
      classId: classes[0]?.id ?? "",
      assignedDate: todayStr,
      dueDate: todayStr,
      description: "",
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function openEditForm(item: HomeworkItem) {
    setEditingItem(item);
    setForm({
      title: item.title,
      subject: item.subject,
      classId: item.classId,
      assignedDate: item.assignedDate,
      dueDate: item.dueDate,
      description: item.description,
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingItem(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (
      !form.title.trim() ||
      !form.subject.trim() ||
      !form.classId ||
      !form.assignedDate ||
      !form.dueDate ||
      !form.description.trim()
    ) {
      setErrorMessage("All fields are required.");
      return;
    }

    if (form.dueDate < form.assignedDate) {
      setErrorMessage("Due date cannot be before assigned date.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingItem) {
        await updateHomeworkRecord(editingItem.id, {
          title: form.title.trim(),
          subject: form.subject.trim(),
          classId: form.classId,
          assignedDate: form.assignedDate,
          dueDate: form.dueDate,
          description: form.description.trim(),
        });
        setSuccessMessage("Homework updated successfully.");
      } else {
        await createHomeworkRecord({
          title: form.title.trim(),
          subject: form.subject.trim(),
          classId: form.classId,
          assignedDate: form.assignedDate,
          dueDate: form.dueDate,
          description: form.description.trim(),
          status: "published",
        });
        setSuccessMessage("Homework assigned successfully.");
      }
      closeForm();
      await reloadData();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Failed to save homework."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleStatus(item: HomeworkItem) {
    const nextStatus: HomeworkStatus =
      item.status === "published" ? "archived" : "published";
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await updateHomeworkStatusRecord(item.id, nextStatus);
      setSuccessMessage(`Homework ${nextStatus} successfully.`);
      await reloadData();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to update homework status."
      );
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
      await deleteHomeworkRecord(deleteTarget.id);
      setDeleteTarget(null);
      setSuccessMessage("Homework deleted successfully.");
      await reloadData();
    } catch (error: unknown) {
      setDeleteTarget(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to delete homework."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  if (isPending || !user || user.role !== USER_ROLES.TEACHER) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="Homework">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="Class Homework"
          description="Assign and manage homework for your assigned classes."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Teacher", href: "/dashboard/teacher" },
            { label: "Homework" },
          ]}
          action={
            classes.length > 0 ? (
              <Button variant="primary" size="md" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                Assign Homework
              </Button>
            ) : undefined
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
            label="Assigned Classes"
            value={`${classes.length}`}
            icon={<BookOpen className="w-5 h-5" />}
          />
          <StatCard
            label="Homework Items"
            value={`${homeworks.length}`}
            icon={<Award className="w-5 h-5 text-[#F59E0B]" />}
          />
        </div>

        {showForm && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>
                {editingItem ? "Edit Homework" : "Assign New Homework"}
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
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Class *
                    </label>
                    <select
                      value={form.classId}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, classId: e.target.value }))
                      }
                      required
                      className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937]"
                    >
                      <option value="">Select authorized class</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — Section {c.section} ({c.academicYear})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Subject *
                    </label>
                    <Input
                      value={form.subject}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, subject: e.target.value }))
                      }
                      placeholder="e.g. Science"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Title *
                    </label>
                    <Input
                      value={form.title}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, title: e.target.value }))
                      }
                      placeholder="Homework title"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        Assigned Date *
                      </label>
                      <Input
                        type="date"
                        value={form.assignedDate}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            assignedDate: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#1F2937]">
                        Due Date *
                      </label>
                      <Input
                        type="date"
                        value={form.dueDate}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, dueDate: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Description *
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Instructions for students..."
                    required
                    className="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937]"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={closeForm}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isSaving}>
                    {isSaving
                      ? "Saving..."
                      : editingItem
                        ? "Update Homework"
                        : "Publish Homework"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {classes.length > 0 && (
          <div className="flex flex-wrap gap-3">
            <select
              value={filterClassId}
              onChange={(e) => setFilterClassId(e.target.value)}
              aria-label="Filter by class"
              className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937]"
            >
              <option value="">All Assigned Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.section})
                </option>
              ))}
            </select>
          </div>
        )}

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : classes.length === 0 ? (
          <EmptyState
            title="No assigned classes"
            description="An administrator must assign you as class teacher before you can publish homework."
          />
        ) : homeworks.length === 0 ? (
          <EmptyState
            title="No homework assigned yet"
            description="Create your first homework assignment for your class."
            action={
              <Button variant="primary" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                Assign Homework
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {homeworks.map((item) => {
                const isOwner = item.teacherId === user.id;
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Badge variant="default">{item.subject}</Badge>
                    </TableCell>
                    <TableCell className="font-semibold">{item.title}</TableCell>
                    <TableCell>
                      {item.className} ({item.classSection})
                    </TableCell>
                    <TableCell>{item.dueDate}</TableCell>
                    <TableCell>
                      <HomeworkStatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setViewingItem(item)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        {isOwner && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openEditForm(item)}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleStatus(item)}
                            >
                              {item.status === "published" ? (
                                <Archive className="w-3.5 h-3.5" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <HomeworkDetailDialog
          item={viewingItem}
          onClose={() => setViewingItem(null)}
        />

        <ConfirmDialog
          open={deleteTarget !== null}
          title="Delete Homework"
          description={
            deleteTarget
              ? `Are you sure you want to delete "${deleteTarget.title}"?`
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
