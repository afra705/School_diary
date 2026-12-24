"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  Trophy,
  UserCheck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { ROLE_NAVIGATION, type NavIconName } from "@/constants/navigation";
import { ROLE_LABELS } from "@/constants/roles";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/types/auth.types";
import { Logo } from "./Logo";

interface DashboardSidebarProps {
  user: AuthUser;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
  isLoggingOut: boolean;
}

const ICON_MAP: Record<NavIconName, React.ComponentType<{ className?: string }>> =
  {
    LayoutDashboard,
    BookOpen,
    Users,
    GraduationCap,
    UserCheck,
    CalendarCheck,
    FileText,
    ClipboardList,
    BarChart3,
    Settings,
    Award,
    Trophy,
    Calendar,
    UserCircle,
  };

export function DashboardSidebar({
  user,
  mobileOpen,
  onCloseMobile,
  onLogout,
  isLoggingOut,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const navItems = ROLE_NAVIGATION[user.role];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#FDE68A] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#FDE68A]">
          <Logo href={navItems[0]?.href ?? "/dashboard"} size="sm" />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FEF9C3] hover:text-[#1F2937]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors",
                  isActive
                    ? "bg-[#FACC15] text-[#1F2937] font-semibold shadow-sm"
                    : "text-[#6B7280] font-medium hover:bg-[#FEF9C3]/70 hover:text-[#1F2937]"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#FDE68A] space-y-3 bg-[#FFFBEB]/60">
          <div className="flex items-center gap-2.5 px-1">
            <div className="w-9 h-9 rounded-full bg-[#FEF9C3] border border-[#FDE68A] text-[#1F2937] flex items-center justify-center shrink-0 font-semibold text-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1F2937] truncate">
                {user.name}
              </p>
              <p className="text-xs text-[#6B7280] truncate">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#FDE68A] bg-white hover:bg-[#FEF9C3] disabled:opacity-60 px-3 py-2 text-sm font-semibold text-[#1F2937] transition-colors cursor-pointer"
          >
            {isLoggingOut ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing out...
              </>
            ) : (
              <>
                <LogOut className="w-4 h-4" />
                Logout
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
