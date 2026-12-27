"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Eye, User, Users } from "lucide-react";
import { HomeworkDetailDialog } from "@/components/homework/HomeworkDetailDialog";
import { HomeworkDueBadge } from "@/components/homework/HomeworkStatusBadge";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { fetchMyLinkedChildren } from "@/services/daily-diary.service";
import { fetchHomeworks } from "@/services/homework.service";
import type { LinkedChildSummary } from "@/types/daily-diary.types";
import type { HomeworkItem } from "@/types/homework.types";

export default function ParentHomeworkPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [children, setChildren] = useState<LinkedChildSummary[]>([]);
  const [selectedChildId, setSelectedChildId] = useState("");
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [today, setToday] = useState("");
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

    if (user.role !== USER_ROLES.PARENT) {
      router.replace(getDashboardPathForRole(user.role, user.status));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const linked = await fetchMyLinkedChildren();
        if (cancelled) {
          return;
        }
        setChildren(linked);
        const activeChild = selectedChildId || linked[0]?.student.id || "";
        if (!selectedChildId && activeChild) {
          setSelectedChildId(activeChild);
        }

        if (activeChild) {
          const res = await fetchHomeworks({
            studentId: activeChild,
            limit: 50,
          });
          if (!cancelled) {
            setToday(new Date().toISOString().slice(0, 10));
            setHomeworks(res.items);
          }
        } else {
          setHomeworks([]);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load child homework."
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
  }, [isPending, user, router, selectedChildId]);

  if (isPending || !user || user.role !== USER_ROLES.PARENT) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="Homework">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="Child Homework"
          description="View published homework assignments for your linked children."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Parent", href: "/dashboard/parent" },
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label="Linked Children"
            value={`${children.length}`}
            icon={<Users className="w-5 h-5" />}
          />
          <StatCard
            label="Published Homework"
            value={`${homeworks.length}`}
            icon={<Award className="w-5 h-5 text-[#F59E0B]" />}
          />
        </div>

        {children.length > 0 && (
          <div>
            <select
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              aria-label="Select linked child"
              className="h-10 rounded-xl border border-amber-200 bg-white px-3.5 text-sm text-[#1F2937]"
            >
              {children.map((c) => (
                <option key={c.student.id} value={c.student.id}>
                  {c.student.name} ({c.relation})
                </option>
              ))}
            </select>
          </div>
        )}

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : children.length === 0 ? (
          <EmptyState
            title="No linked children found"
            description="Ask your school administrator to link your parent account to your child."
          />
        ) : homeworks.length === 0 ? (
          <EmptyState
            title="No published homework"
            description="No published homework assignments are available for the selected child."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {homeworks.map((item) => (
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
