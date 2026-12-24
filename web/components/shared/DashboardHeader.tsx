"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, ChevronDown, ChevronRight, LogOut, Menu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS } from "@/constants/roles";
import type { AuthUser } from "@/types/auth.types";

interface DashboardHeaderProps {
  user: AuthUser;
  sectionLabel?: string;
  onOpenMobile: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

export function DashboardHeader({
  user,
  sectionLabel = "Overview",
  onOpenMobile,
  onLogout,
  isLoggingOut,
}: DashboardHeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="h-16 bg-white border-b border-[#FDE68A] px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open sidebar"
          className="lg:hidden p-2 rounded-xl text-[#1F2937] hover:bg-[#FEF9C3]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-sm min-w-0"
        >
          <Link
            href="/dashboard"
            className="text-[#6B7280] hover:text-[#1F2937] hidden sm:inline"
          >
            Dashboard
          </Link>
          <ChevronRight className="w-4 h-4 text-[#6B7280] hidden sm:inline" />
          <span className="text-[#6B7280] hidden md:inline">
            {ROLE_LABELS[user.role]}
          </span>
          <ChevronRight className="w-4 h-4 text-[#6B7280] hidden md:inline" />
          <span className="font-semibold text-[#1F2937] truncate">
            {sectionLabel}
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-2.5">
        <Badge variant="default" className="hidden sm:inline-flex">
          {ROLE_LABELS[user.role]}
        </Badge>

        <button
          type="button"
          aria-label="Notifications"
          className="relative p-2 rounded-xl text-[#1F2937] hover:bg-[#FEF9C3] transition-colors"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F59E0B]" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF9C3] px-2.5 py-1.5 text-sm font-medium text-[#1F2937] transition-colors cursor-pointer"
          >
            <span className="w-6 h-6 rounded-full bg-[#FACC15] text-[#1F2937] flex items-center justify-center text-xs font-bold">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:inline max-w-[120px] truncate">
              {user.name}
            </span>
            <ChevronDown className="w-4 h-4 text-[#6B7280]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#FDE68A] shadow-lg p-3 z-30 space-y-2">
              <div className="px-2 py-1.5 border-b border-amber-100">
                <p className="text-sm font-semibold text-[#1F2937] truncate">
                  {user.name}
                </p>
                <p className="text-xs text-[#6B7280] truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                disabled={isLoggingOut}
                className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{isLoggingOut ? "Signing out..." : "Logout"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
