"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  ClipboardList,
  FileText,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { EmptyState } from "@/components/shared/EmptyState";
import { LoadingState } from "@/components/shared/LoadingState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { fetchMyLinkedChildren } from "@/services/daily-diary.service";
import type { LinkedChildSummary } from "@/types/daily-diary.types";

export default function ParentMyChildrenPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [children, setChildren] = useState<LinkedChildSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
        const list = await fetchMyLinkedChildren();
        if (!cancelled) {
          setChildren(list);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load linked children."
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

  if (isPending || !user || user.role !== USER_ROLES.PARENT) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="My Children">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="My Linked Children"
          description="View your linked children and jump directly to their diary, attendance, and leave status."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Parent", href: "/dashboard/parent" },
            { label: "My Children" },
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

        {isLoading ? (
          <LoadingState variant="cards" />
        ) : children.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6 text-[#F59E0B]" />}
            title="No linked children found"
            description="Ask your school administrator to link your parent account to your child's student profile."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {children.map((child) => (
              <Card key={child.relationshipId} className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#1F2937]">
                      {child.student.name}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      {child.student.email}
                    </p>
                  </div>
                  <Badge variant="default">{child.relation}</Badge>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-amber-100">
                  <Link href="/dashboard/parent/diary">
                    <Button variant="outline" size="sm">
                      <FileText className="w-3.5 h-3.5" />
                      Daily Diary
                    </Button>
                  </Link>
                  <Link href="/dashboard/parent/attendance">
                    <Button variant="outline" size="sm">
                      <CalendarCheck className="w-3.5 h-3.5" />
                      Attendance
                    </Button>
                  </Link>
                  <Link href="/dashboard/parent/leave">
                    <Button variant="primary" size="sm">
                      <ClipboardList className="w-3.5 h-3.5" />
                      Leave
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
