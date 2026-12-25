"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CheckCircle2, FileText, X } from "lucide-react";
import { DiaryDetailDialog } from "@/components/diary/DiaryDetailDialog";
import { DiaryListCard } from "@/components/diary/DiaryListCard";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchBar } from "@/components/shared/SearchBar";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { fetchClasses } from "@/services/class.service";
import {
  deleteDailyDiaryRecord,
  fetchDailyDiaries,
  updateDailyDiaryRecord,
} from "@/services/daily-diary.service";
import type { SchoolClassItem } from "@/types/class.types";
import type { DailyDiaryItem } from "@/types/daily-diary.types";

export default function AdminDiaryPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [entries, setEntries] = useState<DailyDiaryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterClassId, setFilterClassId] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const [editingEntry, setEditingEntry] = useState<DailyDiaryItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDate, setEditDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [viewingEntry, setViewingEntry] = useState<DailyDiaryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DailyDiaryItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const reloadDiaries = useCallback(
    async (classIdFilter: string, dateFilter: string) => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const [classList, diaryList] = await Promise.all([
          fetchClasses(),
          fetchDailyDiaries({
            classId: classIdFilter || undefined,
            date: dateFilter || undefined,
          }),
        ]);
        setClasses(classList);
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

    if (user.role !== USER_ROLES.ADMIN) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const [classList, diaryList] = await Promise.all([
          fetchClasses(),
          fetchDailyDiaries({
            classId: filterClassId || undefined,
            date: filterDate || undefined,
          }),
        ]);
        if (!cancelled) {
          setClasses(classList);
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

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return entries;
    }
    return entries.filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q) ||
        entry.teacherName.toLowerCase().includes(q) ||
        entry.className.toLowerCase().includes(q)
    );
  }, [entries, searchQuery]);

  function openEditForm(entry: DailyDiaryItem) {
    setEditingEntry(entry);
    setEditTitle(entry.title);
    setEditDescription(entry.description);
    setEditDate(entry.diaryDate);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingEntry) {
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await updateDailyDiaryRecord(editingEntry.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        diaryDate: editDate,
      });
      setEditingEntry(null);
      setSuccessMessage("Diary entry updated successfully.");
      await reloadDiaries(filterClassId, filterDate);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Failed to update diary entry."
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
      setDeleteTarget(null);
      setSuccessMessage("Diary entry deleted successfully.");
      await reloadDiaries(filterClassId, filterDate);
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

  if (isPending || !user || user.role !== USER_ROLES.ADMIN) {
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
          title="Daily Diary Overview"
          description="Monitor, search, and manage daily diary entries across all classes."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Admin", href: "/dashboard/admin" },
            { label: "Daily Diary" },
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label="Total Entries"
            value={`${entries.length}`}
            icon={<FileText className="w-5 h-5" />}
          />
          <StatCard
            label="School Classes"
            value={`${classes.length}`}
            icon={<BookOpen className="w-5 h-5 text-[#F59E0B]" />}
          />
        </div>

        {editingEntry && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle>Edit Diary Entry</CardTitle>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="Close form"
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3]"
              >
                <X className="w-4 h-4" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Title *
                    </label>
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#1F2937]">
                      Diary Date *
                    </label>
                    <Input
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#1F2937]">
                    Description *
                  </label>
                  <textarea
                    rows={4}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    required
                    className="w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingEntry(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" disabled={isSaving}>
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by title, notes, teacher, or class..."
          filterSlot={
            <div className="flex flex-wrap gap-2">
              <select
                value={filterClassId}
                onChange={(e) => setFilterClassId(e.target.value)}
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

              <Input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                aria-label="Filter by date"
                className="w-44"
              />
            </div>
          }
        />

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            title="No diary entries found"
            description="No daily diary entries match your current search or filter criteria."
          />
        ) : (
          <DiaryListCard
            entries={filteredEntries}
            onView={(entry) => setViewingEntry(entry)}
            onEdit={openEditForm}
            onDelete={(entry) => setDeleteTarget(entry)}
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
