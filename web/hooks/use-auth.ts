"use client";

import { useMemo } from "react";
import { isValidUserRole, USER_ROLES } from "@/constants/roles";
import { useSession } from "@/lib/auth-client";
import type { AuthUser } from "@/types/auth.types";

export function useAuth() {
  const { data, isPending, error, refetch } = useSession();

  const rawUser = data?.user;
  const userId = rawUser?.id;
  const userName = rawUser?.name;
  const userEmail = rawUser?.email;
  const userRole = rawUser?.role;
  const userImage = rawUser?.image;

  const user: AuthUser | null = useMemo(() => {
    if (!userId || !userName || !userEmail) {
      return null;
    }
    return {
      id: userId,
      name: userName,
      email: userEmail,
      role: isValidUserRole(userRole) ? userRole : USER_ROLES.STUDENT,
      image: userImage,
    };
  }, [userId, userName, userEmail, userRole, userImage]);

  return {
    user,
    session: data?.session ?? null,
    isPending,
    error,
    refetch,
  };
}
