"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, FileText, Plus, X } from "lucide-react";
import { DiaryDetailDialog } from "@/components/diary/DiaryDetailDialog";
import { DiaryListCard } from "@/components/diary/DiaryListCard";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import {
  createDailyDiaryRecord,
  deleteDailyDiaryRecord,
  fetchDailyDiaries,
  fetchMyTeacherClasses,
  updateDailyDiaryRecord,
} from "@/services/daily-diary.service";
import type { SchoolClassItem } from "@/types/class.types";
import type { DailyDiaryItem } from "@/types/daily-diary.types";

interface DiaryFormState {
  classId: string;
  diaryDate: string;
  title: string;
  description: string;
}

const INITIAL_FORM: DiaryFormState = {
  classId: "",
  diaryDate: "",
  title: "",
  description: "",
};

export default function TeacherDiaryPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [entries, setEntries] = useState<DailyDiaryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [filterClassId, setFilterClassId] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DailyDiaryItem | null>(null);
  const [form, setForm] = useState<DiaryFormState>(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const [viewingEntry, setViewingEntry] = useState<DailyDiaryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DailyDiaryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadDiaryData = useCallback(
    async (classIdFilter: string, dateFilter: string) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const [teacherClasses, diaryList] = await Promise.all([
          fetchMyTeacherClasses(),
          fetchDailyDiaries({
            classId: classIdFilter || undefined,
            date: dateFilter || undefined,
          }),
        ]);
        setClasses(teacherClasses);
        setEntries(diaryList);
      } catch (error: unknown) {
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : "Failed to load daily diaries."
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
    async function init() {
      try {
        const [teacherClasses, diaryList] = await Promise.all([
          fetchMyTeacherClasses(),
          fetchDailyDiaries({
            classId: filterClassId || undefined,
            date: filterDate || undefined,
          }),
        ]);
        if (!cancelled) {
          setClasses(teacherClasses);
          setEntries(diaryList);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load daily diaries."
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
  }, [isPending, user, router, filterClassId, filterDate]);

  function openCreateForm() {
    setEditingEntry(null);
    setForm({
      classId: classes[0]?.id ?? "",
      diaryDate: new Date().toISOString().slice(0, 10),
      title: "",
      description: "",
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function openEditForm(entry: DailyDiaryItem) {
    setEditingEntry(entry);
    setForm({
      classId: entry.classId,
      diaryDate: entry.diaryDate,
      title: entry.title,
      description: entry.description,
    });
    setShowForm(true);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingEntry(null);
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (
      !form.classId ||
      !form.diaryDate ||
      !form.title.trim() ||
      !form.description.trim()
    ) {
      setErrorMessage(
        "Class, diary date, title, and description are required."
      );
      return;
    }

    setIsSaving(true);
    try {
      if (editingEntry) {
        await updateDailyDiaryRecord(editingEntry.id, {
          classId: form.classId,
          diaryDate: form.diaryDate,
          title: form.title.trim(),
          description: form.description.trim(),
        });
        setSuccessMessage("Diary entry updated successfully.");
      } else {
        await createDailyDiaryRecord({
          classId: form.classId,
          diaryDate: form.diaryDate,
          title: form.title.trim(),
          description: form.description.trim(),
        });
        setSuccessMessage("Diary entry published successfully.");
      }

      closeForm();
      await loadDiaryData(filterClassId, filterDate);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to save diary entry."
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
      await deleteDailyDiaryRecord(deleteTarget.id);
      setSuccessMessage("Diary entry deleted successfully.");
      setDeleteTarget(null);
      await loadDiaryData(filterClassId, filterDate);
    } catch (error: unknown) {
      setDeleteTarget(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to delete diary entry."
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
    <DashboardShell user={user} sectionLabel="Daily Diary">
      <div className="max-w-6xl space-y-6">
        <PageHeader
          title="Daily Diary"
          description="Publish and manage daily class notes for your assigned classes."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Teacher", href: "/dashboard/teacher" },
            { label: "Daily Diary" },
          ]}
          action={
            classes.length > 0 ? (
              <Button variant="primary" size="md" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                New Diary Entry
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
            label="Diary Entries"
            value={`${entries.length}`}
            icon={<FileText className="w-5 h-5 text-[#F59E0B]" />}
          />
        </div>

        {showForm && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>
                {editingEntry ? "Edit Diary Entry" : "Create Daily Diary Entry"}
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
                        setForm((prev) => ({
                          ...prev,
                          classId: e.target.value,
                        }))
                      }
                      required
                      className="flex h-10 w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                    >
                      <option value="">Select authorized class</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} — Section {cls.section} ({cls.academicYear}
                          )
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Diary Date *
                    </label>
                    <Input
                      type="date"
                      value={form.diaryDate}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          diaryDate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Title *
                  </label>
                  <Input
                    value={form.title}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Mathematics & Science Daily Summary"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Diary Description / Daily Notes *
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Write today's class notes, topics covered, and reminders..."
                    required
                    className="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#6B7280]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={closeForm}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isSaving}>
                    {isSaving
                      ? "Saving..."
                      : editingEntry
                        ? "Update Entry"
                        : "Publish Entry"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={filterClassId}
            onChange={(e) => setFilterClassId(e.target.value)}
            aria-label="Filter by class"
            className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <option value="">All Assigned Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} — Section {cls.section}
              </option>
            ))}
          </select>

          <Input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            aria-label="Filter by date"
            className="sm:w-48"
          />

          {(filterClassId || filterDate) && (
            <Button
              variant="outline"
              onClick={() => {
                setFilterClassId("");
                setFilterDate("");
              }}
            >
              Clear Filters
            </Button>
          )}
        </div>

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : classes.length === 0 ? (
          <EmptyState
            title="No assigned classes yet"
            description="An administrator must assign you as a class teacher before you can publish daily diary entries."
          />
        ) : entries.length === 0 ? (
          <EmptyState
            title="No diary entries found"
            description="Create your first daily diary entry or adjust the class/date filters."
            action={
              <Button variant="primary" onClick={openCreateForm}>
                <Plus className="w-4 h-4" />
                New Diary Entry
              </Button>
            }
          />
        ) : (
          <DiaryListCard
            entries={entries}
            onView={(entry) => setViewingEntry(entry)}
            onEdit={openEditForm}
            onDelete={(entry) => setDeleteTarget(entry)}
            canEditEntry={(entry) => entry.createdBy === user.id}
          />
        )}

        <DiaryDetailDialog
          entry={viewingEntry}
          onClose={() => setViewingEntry(null)}
        />

        <ConfirmDialog
          open={deleteTarget !== null}
          title="Delete Diary Entry"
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
