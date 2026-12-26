"use client";

import { useMemo } from "react";
import { isValidUserRole, USER_ROLES } from "@/constants/roles";
import { useSession } from "@/lib/auth-client";
import type { AuthUser } from "@/types/auth.types";

interface SessionUserWithStatus {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  image?: string | null;
  status?: string | null;
}

export function useAuth() {
  const { data, isPending, error, refetch } = useSession();

  const rawUser = data?.user as SessionUserWithStatus | undefined;
  const userId = rawUser?.id;
  const userName = rawUser?.name;
  const userEmail = rawUser?.email;
  const userRole = rawUser?.role;
  const userImage = rawUser?.image;
  const userStatus = rawUser?.status;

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
      status: userStatus ?? "active",
    };
  }, [userId, userName, userEmail, userRole, userImage, userStatus]);

  return {
    user,
    session: data?.session ?? null,
    isPending,
    error,
    refetch,
  };
}
