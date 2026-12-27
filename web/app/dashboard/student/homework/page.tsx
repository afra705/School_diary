"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Calendar, Eye, User } from "lucide-react";
import { HomeworkDetailDialog } from "@/components/homework/HomeworkDetailDialog";
import { HomeworkDueBadge } from "@/components/homework/HomeworkStatusBadge";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchBar } from "@/components/shared/SearchBar";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { fetchHomeworks } from "@/services/homework.service";
import type { HomeworkItem } from "@/types/homework.types";

export default function StudentHomeworkPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [today, setToday] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [dueFilter, setDueFilter] = useState<"all" | "overdue" | "upcoming">(
    "all"
  );

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewingItem, setViewingItem] = useState<HomeworkItem | null>(null);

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
        const res = await fetchHomeworks({
          search: searchQuery || undefined,
          subject: subjectFilter || undefined,
          limit: 50,
        });
        if (!cancelled) {
          setToday(new Date().toISOString().slice(0, 10));
          setHomeworks(res.items);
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
  }, [isPending, user, router, searchQuery, subjectFilter]);

  const filteredHomeworks = useMemo(() => {
    if (!today || dueFilter === "all") {
      return homeworks;
    }
    if (dueFilter === "overdue") {
      return homeworks.filter((h) => h.dueDate < today);
    }
    return homeworks.filter((h) => h.dueDate >= today);
  }, [homeworks, dueFilter, today]);

  if (
    isPending ||
    !user ||
    user.role !== USER_ROLES.STUDENT ||
    user.status !== "active"
  ) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  const overdueCount = today
    ? homeworks.filter((h) => h.dueDate < today).length
    : 0;
  const upcomingCount = today
    ? homeworks.filter((h) => h.dueDate >= today).length
    : homeworks.length;

  return (
    <DashboardShell user={user} sectionLabel="Homework">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="My Homework"
          description="View published homework assignments and due dates for your class."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Student", href: "/dashboard/student" },
            { label: "Homework" },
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Total Published"
            value={`${homeworks.length}`}
            icon={<Award className="w-5 h-5" />}
          />
          <StatCard
            label="Upcoming"
            value={`${upcomingCount}`}
            icon={<Calendar className="w-5 h-5 text-[#2563EB]" />}
          />
          <StatCard
            label="Overdue"
            value={`${overdueCount}`}
            icon={<Calendar className="w-5 h-5 text-[#DC2626]" />}
          />
        </div>

        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search homework by title or description..."
          filterSlot={
            <div className="flex flex-wrap gap-2">
              <Input
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                placeholder="Filter subject"
                className="w-36"
              />
              <select
                value={dueFilter}
                onChange={(e) =>
                  setDueFilter(
                    e.target.value as "all" | "overdue" | "upcoming"
                  )
                }
                aria-label="Filter by due status"
                className="h-10 rounded-xl border border-amber-200 bg-white px-3 text-sm text-[#1F2937]"
              >
                <option value="all">All</option>
                <option value="upcoming">Upcoming</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
          }
        />

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : filteredHomeworks.length === 0 ? (
          <EmptyState
            title="No homework found"
            description="No published homework assignments match your current filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHomeworks.map((item) => (
              <Card key={item.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="default">{item.subject}</Badge>
                    <HomeworkDueBadge dueDate={item.dueDate} today={today} />
                  </div>
                  <h3 className="text-base font-bold text-[#1F2937]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#6B7280] line-clamp-3">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-amber-100 flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                  <div className="space-y-0.5">
                    <p className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {item.teacherName}
                    </p>
                    <p>
                      Assigned: {item.assignedDate} &bull; Due:{" "}
                      <strong className="text-[#1F2937]">{item.dueDate}</strong>
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewingItem(item)}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Read
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        <HomeworkDetailDialog
          item={viewingItem}
          onClose={() => setViewingItem(null)}
        />
      </div>
    </DashboardShell>
  );
}
