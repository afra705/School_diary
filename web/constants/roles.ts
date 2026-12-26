export const USER_ROLES = {
  ADMIN: "admin",
  TEACHER: "teacher",
  STUDENT: "student",
  PARENT: "parent",
  ACTIVITY_COORDINATOR: "activity_coordinator",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  admin: "/dashboard/admin",
  teacher: "/dashboard/teacher",
  student: "/dashboard/student",
  parent: "/dashboard/parent",
  activity_coordinator: "/dashboard/activity-coordinator",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrator",
  teacher: "Teacher",
  student: "Student",
  parent: "Parent",
  activity_coordinator: "Activity Coordinator",
};

export function isValidUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    Object.values(USER_ROLES).some((role) => role === value)
  );
}

export function getDashboardPathForRole(
  role: unknown,
  status?: string | null
): string {
  if (isValidUserRole(role)) {
    if (role === USER_ROLES.STUDENT && status && status !== "active") {
      return "/dashboard/student/pending-approval";
    }
    return ROLE_DASHBOARD_PATHS[role];
  }

  return ROLE_DASHBOARD_PATHS.student;
}
