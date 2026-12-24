import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:5000";

export const authClient = createAuthClient({
  baseURL: apiBaseUrl,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [adminClient()],
});

export const { useSession, signIn, signUp, signOut, getSession } = authClient;
