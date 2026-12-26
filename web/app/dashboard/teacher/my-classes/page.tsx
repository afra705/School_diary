"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, CalendarCheck, ClipboardList, FileText } from "lucide-react";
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
import { fetchMyTeacherClasses } from "@/services/daily-diary.service";
import type { SchoolClassItem } from "@/types/class.types";

export default function TeacherMyClassesPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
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

    if (user.role !== USER_ROLES.TEACHER) {
      router.replace(getDashboardPathForRole(user.role));
      return;
    }

    let cancelled = false;
    async function init() {
      try {
        const list = await fetchMyTeacherClasses();
        if (!cancelled) {
          setClasses(list);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : "Failed to load assigned classes."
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

  if (isPending || !user || user.role !== USER_ROLES.TEACHER) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  return (
    <DashboardShell user={user} sectionLabel="My Classes">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title="My Assigned Classes"
          description="Classes assigned to you as class teacher."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Teacher", href: "/dashboard/teacher" },
            { label: "My Classes" },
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
        ) : classes.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-6 h-6 text-[#F59E0B]" />}
            title="No assigned classes"
            description="An administrator must assign you as class teacher for a class."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {classes.map((cls) => (
              <Card key={cls.id} className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#1F2937]">
                      {cls.name} — Section {cls.section}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Academic Year {cls.academicYear}
                    </p>
                  </div>
                  <Badge variant="success">{cls.status}</Badge>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-amber-100">
                  <Link href="/dashboard/teacher/diary">
                    <Button variant="outline" size="sm">
                      <FileText className="w-3.5 h-3.5" />
                      Daily Diary
                    </Button>
                  </Link>
                  <Link href="/dashboard/teacher/attendance">
                    <Button variant="primary" size="sm">
                      <CalendarCheck className="w-3.5 h-3.5" />
                      Take Attendance
                    </Button>
                  </Link>
                  <Link href="/dashboard/teacher/leave">
                    <Button variant="outline" size="sm">
                      <ClipboardList className="w-3.5 h-3.5" />
                      Leave Requests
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
