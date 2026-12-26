import { isValidUserRole, USER_ROLES } from "@/constants/roles";
import { authClient } from "@/lib/auth-client";
import type {
  AuthActionResult,
  AuthUser,
  LoginCredentials,
  RegisterPayload,
} from "@/types/auth.types";

function mapSessionUser(rawUser: {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  image?: string | null;
  status?: string | null;
}): AuthUser {
  return {
    id: rawUser.id,
    name: rawUser.name,
    email: rawUser.email,
    role: isValidUserRole(rawUser.role) ? rawUser.role : USER_ROLES.STUDENT,
    image: rawUser.image,
    status: rawUser.status ?? "active",
  };
}

export async function loginWithEmail(
  credentials: LoginCredentials
): Promise<AuthActionResult> {
  const result = await authClient.signIn.email({
    email: credentials.email.trim(),
    password: credentials.password,
    rememberMe: credentials.rememberMe ?? true,
  });

  if (result.error) {
    return {
      success: false,
      error: result.error.message || "Invalid email or password.",
    };
  }

  if (!result.data?.user) {
    return {
      success: false,
      error: "Unable to sign in. Please try again.",
    };
  }

  return {
    success: true,
    user: mapSessionUser(result.data.user),
  };
}

export async function registerStudentAccount(
  payload: RegisterPayload
): Promise<AuthActionResult> {
  const result = await authClient.signUp.email({
    name: payload.name.trim(),
    email: payload.email.trim(),
    password: payload.password,
  });

  if (result.error) {
    return {
      success: false,
      error: result.error.message || "Registration failed. Please try again.",
    };
  }

  if (!result.data?.user) {
    return {
      success: false,
      error: "Unable to complete registration. Please try again.",
    };
  }

  return {
    success: true,
    user: mapSessionUser(result.data.user),
  };
}

export async function logoutSession(): Promise<AuthActionResult> {
  const result = await authClient.signOut();

  if (result.error) {
    return {
      success: false,
      error: result.error.message || "Failed to sign out.",
    };
  }

  return { success: true };
}

export async function fetchCurrentSession(): Promise<AuthUser | null> {
  const result = await authClient.getSession();

  if (result.error || !result.data?.user) {
    return null;
  }

  return mapSessionUser(result.data.user);
}
