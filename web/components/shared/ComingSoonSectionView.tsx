"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROLE_NAVIGATION } from "@/constants/navigation";
import {
  getDashboardPathForRole,
  ROLE_LABELS,
  type UserRole,
} from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
import { DashboardShell } from "./DashboardShell";
import { EmptyState } from "./EmptyState";
import { LoadingState } from "./LoadingState";
import { PageHeader } from "./PageHeader";

interface ComingSoonSectionViewProps {
  expectedRole: UserRole;
}

function ComingSoonSectionContent({
  expectedRole,
}: ComingSoonSectionViewProps) {
  const router = useRouter();
  const params = useParams<{ section?: string }>();
  const { user, isPending } = useAuth();

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.role !== expectedRole) {
      router.replace(getDashboardPathForRole(user.role));
    }
  }, [isPending, user, expectedRole, router]);

  if (isPending || !user || user.role !== expectedRole) {
    return (
      <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
        <LoadingState message="Verifying session..." />
      </div>
    );
  }

  const sectionSlug = typeof params?.section === "string" ? params.section : "";
  const navItems = ROLE_NAVIGATION[user.role];
  const matchedItem = navItems.find((item) => item.slug === sectionSlug);
  const title = matchedItem?.label || "Module";
  const description =
    matchedItem?.description ||
    "This School Diary module is scheduled for an upcoming step.";

  return (
    <DashboardShell user={user} sectionLabel={title}>
      <div className="max-w-4xl space-y-6">
        <PageHeader
          title={title}
          description={description}
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: ROLE_LABELS[user.role], href: navItems[0]?.href },
            { label: title },
          ]}
        />

        <EmptyState
          icon={<Clock className="w-6 h-6 text-[#F59E0B]" />}
          title={`${title} — Coming Soon`}
          description="This feature will be connected to live School Diary APIs in an upcoming step. No placeholder or mock records are shown."
          action={
            <Link href={navItems[0]?.href ?? "/dashboard"}>
              <Button variant="primary" size="md">
                Back to Overview
              </Button>
            </Link>
          }
        />
      </div>
    </DashboardShell>
  );
}

export function ComingSoonSectionView({
  expectedRole,
}: ComingSoonSectionViewProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFFBEB] flex items-center justify-center">
          <LoadingState message="Loading module..." />
        </div>
      }
    >
      <ComingSoonSectionContent expectedRole={expectedRole} />
    </Suspense>
  );
}
