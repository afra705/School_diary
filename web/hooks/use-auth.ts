"use client";

import { isValidUserRole, USER_ROLES } from "@/constants/roles";
import { useSession } from "@/lib/auth-client";
import type { AuthUser } from "@/types/auth.types";

export function useAuth() {
  const { data, isPending, error, refetch } = useSession();

  const user: AuthUser | null = data?.user
    ? {
        id: data.user.id,
        name: data.user.name,
        email: data.user.email,
        role: isValidUserRole(data.user.role)
          ? data.user.role
          : USER_ROLES.STUDENT,
        image: data.user.image,
      }
    : null;

  return {
    user,
    session: data?.session ?? null,
    isPending,
    error,
    refetch,
  };
}
