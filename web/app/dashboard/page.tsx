"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoadingState } from "@/components/shared/LoadingState";
import { getDashboardPathForRole } from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";

export default function DashboardIndexPage() {
  const router = useRouter();
  const { user, isPending } = useAuth();

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    router.replace(getDashboardPathForRole(user.role, user.status));
  }, [isPending, user, router]);

  return (
    <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
      <LoadingState message="Loading your dashboard..." />
    </div>
  );
}
