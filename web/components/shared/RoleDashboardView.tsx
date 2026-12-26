"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Layers,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_NAVIGATION } from "@/constants/navigation";
import {
  getDashboardPathForRole,
  ROLE_LABELS,
  USER_ROLES,
  type UserRole,
} from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { fetchStudentMe } from "@/services/student.service";
import type { StudentMeData } from "@/types/student.types";
import { DashboardShell } from "./DashboardShell";
import { LoadingState } from "./LoadingState";
import { PageHeader } from "./PageHeader";
import { StatCard } from "./StatCard";

interface RoleDashboardViewProps {
  expectedRole: UserRole;
  title: string;
  subtitle: string;
}

export function RoleDashboardView({
  expectedRole,
  title,
  subtitle,
}: RoleDashboardViewProps) {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const [studentMe, setStudentMe] = useState<StudentMeData | null>(null);

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== expectedRole) {
      router.replace(getDashboardPathForRole(user.role, user.status));
      return;
    }

    if (user.role === USER_ROLES.STUDENT && user.status !== "active") {
      router.replace("/dashboard/student/pending-approval");
      return;
    }

    if (user.role === USER_ROLES.STUDENT) {
      let cancelled = false;
      fetchStudentMe()
        .then((me) => {
          if (!cancelled) {
            if (me.accountStatus !== "active") {
              router.replace("/dashboard/student/pending-approval");
              return;
            }
            setStudentMe(me);
          }
        })
        .catch(() => undefined);
      return () => {
        cancelled = true;
      };
    }
  }, [isPending, user, expectedRole, router]);

  if (
    isPending ||
    !user ||
    user.role !== expectedRole ||
    (user.role === USER_ROLES.STUDENT && user.status !== "active")
  ) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  const navItems = ROLE_NAVIGATION[user.role].filter((item) => item.slug !== "");

  return (
    <DashboardShell user={user} sectionLabel="Overview">
      <div className="max-w-5xl space-y-6">
        <PageHeader
          title={title}
          description={subtitle}
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: ROLE_LABELS[user.role] },
            { label: "Overview" },
          ]}
          action={
            <Badge variant="primary" className="px-3 py-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              {ROLE_LABELS[user.role]}
            </Badge>
          }
        />

        <div className="rounded-2xl bg-[#FEF9C3] border border-[#FDE68A] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#1F2937]">
              Welcome back, {user.name}
            </h2>
            <p className="text-sm text-[#6B7280]">
              You are signed in with verified{" "}
              <span className="font-semibold text-[#1F2937]">
                {ROLE_LABELS[user.role]}
              </span>{" "}
              access.
            </p>
          </div>
          <Badge variant="success" className="self-start sm:self-center">
            Session Active
          </Badge>
        </div>

        {user.role === USER_ROLES.STUDENT && studentMe && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#F59E0B]" />
                Academic Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div>
                <p className="text-xs text-[#6B7280]">Student ID</p>
                <p className="text-sm font-bold text-[#1F2937] font-mono">
                  {studentMe.studentId || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Class</p>
                <p className="text-sm font-bold text-[#1F2937]">
                  {studentMe.className || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Section</p>
                <p className="text-sm font-bold text-[#1F2937]">
                  {studentMe.classSection || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Roll Number</p>
                <p className="text-sm font-bold text-[#1F2937]">
                  {studentMe.rollNumber ? `#${studentMe.rollNumber}` : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Academic Year</p>
                <p className="text-sm font-bold text-[#1F2937]">
                  {studentMe.academicYear || "—"}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Verified Role"
            value={ROLE_LABELS[user.role]}
            helper="Enforced by backend session"
            icon={<ShieldCheck className="w-5 h-5" />}
          />
          <StatCard
            label="Account Status"
            value="Active"
            helper={user.email}
            icon={<UserCheck className="w-5 h-5" />}
          />
          <StatCard
            label="Available Modules"
            value={`${navItems.length}`}
            helper="Role-specific workspace sections"
            icon={
              user.role === USER_ROLES.STUDENT ? (
                <BookOpen className="w-5 h-5" />
              ) : (
                <Layers className="w-5 h-5" />
              )
            }
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Workspace Modules</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/50 hover:bg-[#FEF9C3]/70 p-4 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1F2937]">
                    {item.label}
                  </p>
                  <p className="text-xs text-[#6B7280] line-clamp-1">
                    {item.description}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6B7280] group-hover:text-[#1F2937] shrink-0" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
