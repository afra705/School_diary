"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Users } from "lucide-react";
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
import {
  fetchDailyDiaries,
  fetchMyLinkedChildren,
} from "@/services/daily-diary.service";
import type {
  DailyDiaryItem,
  LinkedChildSummary,
} from "@/types/daily-diary.types";

export default function ParentDiaryPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [children, setChildren] = useState<LinkedChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [entries, setEntries] = useState<DailyDiaryItem[]>([]);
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
          const diaryList = await fetchDailyDiaries({
            studentId: activeChildId,
            date: filterDate || undefined,
          });
          if (!cancelled) {
            setEntries(diaryList);
          }
        } else {
          setEntries([]);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load child diary."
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
  }, [isPending, user, router, selectedChildId, filterDate]);

  if (isPending || !user || user.role !== USER_ROLES.PARENT) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="Daily Diary">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="Child Daily Diary"
          description="Select one of your linked children to view their class daily diary."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Parent", href: "/dashboard/parent" },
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label="Linked Children"
            value={`${children.length}`}
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard
            label="Diary Entries"
            value={`${entries.length}`}
            icon={<FileText className="w-5 h-5 text-[#F59E0B]" />}
          />
        </div>

        {children.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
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
        )}

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : children.length === 0 ? (
          <EmptyState
            title="No linked children found"
            description="Ask your school administrator to link your parent account to your child's student account."
          />
        ) : entries.length === 0 ? (
          <EmptyState
            title="No diary entries found"
            description="No daily diary notes are available for the selected child and date."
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
