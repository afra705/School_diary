"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import { DiaryDetailDialog } from "@/components/diary/DiaryDetailDialog";
import { DiaryListCard } from "@/components/diary/DiaryListCard";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { fetchDailyDiaries } from "@/services/daily-diary.service";
import type { DailyDiaryItem } from "@/types/daily-diary.types";

export default function StudentDiaryPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [entries, setEntries] = useState<DailyDiaryItem[]>([]);
  const [filterDate, setFilterDate] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewingEntry, setViewingEntry] = useState<DailyDiaryItem | null>(null);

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
        const list = await fetchDailyDiaries({
          date: filterDate || undefined,
        });
        if (!cancelled) {
          setEntries(list);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load your class diary."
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
  }, [isPending, user, router, filterDate]);

  if (isPending || !user || user.role !== USER_ROLES.STUDENT) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="My Diary">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="My Class Diary"
          description="Read daily notes and updates published for your class."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Student", href: "/dashboard/student" },
            { label: "My Diary" },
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label="Diary Entries"
            value={`${entries.length}`}
            helper="Scoped to your enrolled class"
            icon={<FileText className="w-5 h-5" />}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            aria-label="Filter by date"
            className="sm:w-48"
          />
          {filterDate && (
            <Button variant="outline" onClick={() => setFilterDate("")}>
              Clear Date
            </Button>
          )}
        </div>

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : entries.length === 0 ? (
          <EmptyState
            title="No diary entries available"
            description="No daily diary notes have been published for your class matching the selected filter."
          />
        ) : (
          <DiaryListCard
            entries={entries}
            onView={(entry) => setViewingEntry(entry)}
          />
        )}

        <DiaryDetailDialog
          entry={viewingEntry}
          onClose={() => setViewingEntry(null)}
        />
      </div>
    </DashboardShell>
  );
}
