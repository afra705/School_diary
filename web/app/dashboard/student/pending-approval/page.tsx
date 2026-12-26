"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, LogOut, ShieldAlert } from "lucide-react";
import { LoadingState } from "@/components/shared/LoadingState";
import { Logo } from "@/components/shared/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDashboardPathForRole, USER_ROLES } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { logoutSession } from "@/services/auth.service";
import { fetchStudentMe } from "@/services/student.service";
import type { StudentMeData } from "@/types/student.types";

export default function StudentPendingApprovalPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const [me, setMe] = useState<StudentMeData | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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

    let cancelled = false;
    fetchStudentMe()
      .then((data) => {
        if (cancelled) {
          return;
        }
        if (data.accountStatus === "active") {
          router.replace("/dashboard/student");
          return;
        }
        setMe(data);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [isPending, user, router]);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logoutSession();
      router.replace("/login");
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (isPending || !user) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Checking account status..." />
      </div>
    );
  }

  const isInactive = me?.accountStatus === "inactive";

  return (
    <div className="min-h-screen bg-[#FFFBEB] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <Logo href="/" size="lg" />
        </div>

        <Card className="p-8 space-y-6 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FEF9C3] border border-[#FDE68A] flex items-center justify-center">
            {isInactive ? (
              <ShieldAlert className="w-7 h-7 text-[#DC2626]" />
            ) : (
              <Clock className="w-7 h-7 text-[#F59E0B]" />
            )}
          </div>

          <div className="space-y-2">
            <Badge variant={isInactive ? "danger" : "primary"}>
              {isInactive ? "Account Inactive" : "Pending Admin Approval"}
            </Badge>
            <h1 className="text-2xl font-bold text-[#1F2937] pt-1">
              {isInactive
                ? "Student Account Inactive"
                : "Registration Successful"}
            </h1>
            <p className="text-sm text-[#6B7280] leading-relaxed">
              {isInactive
                ? "Your student account is currently inactive. Please contact your school administrator for assistance."
                : "Your registration is successful. Your account is waiting for school admin approval."}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-4 text-left space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[#6B7280]">Student Name</span>
              <span className="font-semibold text-[#1F2937]">{user.name}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6B7280]">Email</span>
              <span className="font-medium text-[#1F2937]">{user.email}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#6B7280]">Academic Assignment</span>
              <span className="font-medium text-[#1F2937]">
                {me?.studentId && me?.className
                  ? `${me.studentId} — ${me.className} (${me.classSection}) #${me.rollNumber}`
                  : "Awaiting class & roll assignment"}
              </span>
            </div>
          </div>

          <div className="pt-2 flex justify-center">
            <Button
              variant="outline"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              <LogOut className="w-4 h-4" />
              {isLoggingOut ? "Signing out..." : "Logout"}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
