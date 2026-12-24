"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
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
  type UserRole,
} from "@/constants/roles";
import { useAuth } from "@/hooks/use-auth";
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
            icon={<Layers className="w-5 h-5" />}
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
