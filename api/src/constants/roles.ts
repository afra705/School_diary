export const USER_ROLES = {
  ADMIN: "admin",
  TEACHER: "teacher",
  STUDENT: "student",
  PARENT: "parent",
  ACTIVITY_COORDINATOR: "activity_coordinator",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const ALL_USER_ROLES: readonly UserRole[] = Object.values(USER_ROLES);

export function isValidUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    ALL_USER_ROLES.some((role) => role === value)
  );
}
