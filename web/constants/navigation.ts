import type { UserRole } from "@/constants/roles";

export type NavIconName =
  | "LayoutDashboard"
  | "BookOpen"
  | "Users"
  | "GraduationCap"
  | "UserCheck"
  | "CalendarCheck"
  | "FileText"
  | "ClipboardList"
  | "BarChart3"
  | "Settings"
  | "Award"
  | "Trophy"
  | "Calendar"
  | "UserCircle";

export interface DashboardNavItem {
  label: string;
  slug: string;
  href: string;
  icon: NavIconName;
  description: string;
}

export const ROLE_NAVIGATION: Record<UserRole, DashboardNavItem[]> = {
  admin: [
    {
      label: "Overview",
      slug: "",
      href: "/dashboard/admin",
      icon: "LayoutDashboard",
      description: "School-wide administrative summary and quick access.",
    },
    {
      label: "Classes",
      slug: "classes",
      href: "/dashboard/admin/classes",
      icon: "BookOpen",
      description: "Create and manage school classes, sections, and academic years.",
    },
    {
      label: "Students",
      slug: "students",
      href: "/dashboard/admin/students",
      icon: "GraduationCap",
      description: "Manage student admissions, profiles, and class assignments.",
    },
    {
      label: "Teachers",
      slug: "teachers",
      href: "/dashboard/admin/teachers",
      icon: "UserCheck",
      description: "Manage faculty accounts and class teacher assignments.",
    },
    {
      label: "Parents",
      slug: "parents",
      href: "/dashboard/admin/parents",
      icon: "Users",
      description: "Link parents and guardians with their children.",
    },
    {
      label: "Daily Diary",
      slug: "diary",
      href: "/dashboard/admin/diary",
      icon: "FileText",
      description: "Monitor daily classroom diary entries across all classes.",
    },
    {
      label: "Homework",
      slug: "homework",
      href: "/dashboard/admin/homework",
      icon: "Award",
      description: "Create, publish, and manage homework across all classes.",
    },
    {
      label: "Attendance",
      slug: "attendance",
      href: "/dashboard/admin/attendance",
      icon: "CalendarCheck",
      description: "Review school-wide attendance logs and summaries.",
    },
    {
      label: "Leave Applications",
      slug: "leave",
      href: "/dashboard/admin/leave",
      icon: "ClipboardList",
      description: "Oversee student and staff leave requests.",
    },
    {
      label: "Reports",
      slug: "reports",
      href: "/dashboard/admin/reports",
      icon: "BarChart3",
      description: "View academic and operational reports.",
    },
    {
      label: "Settings",
      slug: "settings",
      href: "/dashboard/admin/settings",
      icon: "Settings",
      description: "Configure school profile and academic preferences.",
    },
  ],
  teacher: [
    {
      label: "Overview",
      slug: "",
      href: "/dashboard/teacher",
      icon: "LayoutDashboard",
      description: "Your daily teaching schedule and class summary.",
    },
    {
      label: "My Classes",
      slug: "my-classes",
      href: "/dashboard/teacher/my-classes",
      icon: "BookOpen",
      description: "View assigned classes and student rosters.",
    },
    {
      label: "Daily Diary",
      slug: "diary",
      href: "/dashboard/teacher/diary",
      icon: "FileText",
      description: "Publish daily class notes and announcements.",
    },
    {
      label: "Attendance",
      slug: "attendance",
      href: "/dashboard/teacher/attendance",
      icon: "CalendarCheck",
      description: "Mark and review daily student attendance.",
    },
    {
      label: "Leave Applications",
      slug: "leave",
      href: "/dashboard/teacher/leave",
      icon: "ClipboardList",
      description: "Review student leave requests for your classes.",
    },
    {
      label: "Homework",
      slug: "homework",
      href: "/dashboard/teacher/homework",
      icon: "Award",
      description: "Assign and track homework tasks.",
    },
    {
      label: "Profile",
      slug: "profile",
      href: "/dashboard/teacher/profile",
      icon: "UserCircle",
      description: "View your teacher account details.",
    },
  ],
  student: [
    {
      label: "Overview",
      slug: "",
      href: "/dashboard/student",
      icon: "LayoutDashboard",
      description: "Your daily school overview and upcoming reminders.",
    },
    {
      label: "My Diary",
      slug: "diary",
      href: "/dashboard/student/diary",
      icon: "FileText",
      description: "Read daily notes and updates from your teachers.",
    },
    {
      label: "Attendance",
      slug: "attendance",
      href: "/dashboard/student/attendance",
      icon: "CalendarCheck",
      description: "Track your attendance record.",
    },
    {
      label: "Leave",
      slug: "leave",
      href: "/dashboard/student/leave",
      icon: "ClipboardList",
      description: "Submit and track your leave applications.",
    },
    {
      label: "Homework",
      slug: "homework",
      href: "/dashboard/student/homework",
      icon: "BookOpen",
      description: "View assigned homework and due dates.",
    },
    {
      label: "Study Planner",
      slug: "study-planner",
      href: "/dashboard/student/study-planner",
      icon: "ClipboardList",
      description: "Organize your daily study goals.",
    },
    {
      label: "Results",
      slug: "results",
      href: "/dashboard/student/results",
      icon: "Award",
      description: "Check exam results and academic progress.",
    },
    {
      label: "Activities",
      slug: "activities",
      href: "/dashboard/student/activities",
      icon: "Trophy",
      description: "Explore school clubs and extracurricular events.",
    },
    {
      label: "Profile",
      slug: "profile",
      href: "/dashboard/student/profile",
      icon: "UserCircle",
      description: "View your student account information.",
    },
  ],
  parent: [
    {
      label: "Overview",
      slug: "",
      href: "/dashboard/parent",
      icon: "LayoutDashboard",
      description: "Overview for your linked children.",
    },
    {
      label: "My Children",
      slug: "my-children",
      href: "/dashboard/parent/my-children",
      icon: "Users",
      description: "View your linked children only.",
    },
    {
      label: "Daily Diary",
      slug: "diary",
      href: "/dashboard/parent/diary",
      icon: "FileText",
      description: "Read daily diary notes for your linked children.",
    },
    {
      label: "Attendance",
      slug: "attendance",
      href: "/dashboard/parent/attendance",
      icon: "CalendarCheck",
      description: "Monitor attendance for your linked children.",
    },
    {
      label: "Leave Status",
      slug: "leave",
      href: "/dashboard/parent/leave",
      icon: "ClipboardList",
      description: "Submit and track leave applications for your children.",
    },
    {
      label: "Homework",
      slug: "homework",
      href: "/dashboard/parent/homework",
      icon: "BookOpen",
      description: "Check homework assignments for your linked children.",
    },
    {
      label: "Results",
      slug: "results",
      href: "/dashboard/parent/results",
      icon: "Award",
      description: "Review academic results for your linked children.",
    },
    {
      label: "Activities",
      slug: "activities",
      href: "/dashboard/parent/activities",
      icon: "Trophy",
      description: "See extracurricular participation for your children.",
    },
    {
      label: "Profile",
      slug: "profile",
      href: "/dashboard/parent/profile",
      icon: "UserCircle",
      description: "View your parent account details.",
    },
  ],
  activity_coordinator: [
    {
      label: "Overview",
      slug: "",
      href: "/dashboard/activity-coordinator",
      icon: "LayoutDashboard",
      description: "Extracurricular activities and events overview.",
    },
    {
      label: "Activities",
      slug: "activities",
      href: "/dashboard/activity-coordinator/activities",
      icon: "Trophy",
      description: "Manage school clubs and co-curricular programs.",
    },
    {
      label: "Events",
      slug: "events",
      href: "/dashboard/activity-coordinator/events",
      icon: "Calendar",
      description: "Schedule and publish school events.",
    },
    {
      label: "Participants",
      slug: "participants",
      href: "/dashboard/activity-coordinator/participants",
      icon: "Users",
      description: "Track student participation in activities.",
    },
    {
      label: "Reports",
      slug: "reports",
      href: "/dashboard/activity-coordinator/reports",
      icon: "BarChart3",
      description: "Generate activity and event participation summaries.",
    },
    {
      label: "Profile",
      slug: "profile",
      href: "/dashboard/activity-coordinator/profile",
      icon: "UserCircle",
      description: "View your coordinator account details.",
    },
  ],
};
