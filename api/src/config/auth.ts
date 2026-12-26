import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { USER_ROLES } from "../constants/roles";
import { getDB } from "./db";

const SEVEN_DAYS_IN_SECONDS = 60 * 60 * 24 * 7;
const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

function createAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:5000",
    trustedOrigins: [process.env.CLIENT_URL || "http://localhost:3000"],
    database: mongodbAdapter(getDB()),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    session: {
      expiresIn: SEVEN_DAYS_IN_SECONDS,
      updateAge: ONE_DAY_IN_SECONDS,
    },
    user: {
      additionalFields: {
        phone: {
          type: "string",
          required: false,
        },
        status: {
          type: "string",
          required: false,
          defaultValue: "pending",
          input: false,
        },
      },
    },
    plugins: [
      admin({
        defaultRole: USER_ROLES.STUDENT,
        adminRoles: [USER_ROLES.ADMIN],
        roles: {
          [USER_ROLES.ADMIN]: adminAc,
          [USER_ROLES.TEACHER]: userAc,
          [USER_ROLES.STUDENT]: userAc,
          [USER_ROLES.PARENT]: userAc,
          [USER_ROLES.ACTIVITY_COORDINATOR]: userAc,
        },
      }),
    ],
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;

let authInstance: AuthInstance | null = null;

export function getAuth(): AuthInstance {
  if (!authInstance) {
    authInstance = createAuth();
  }

  return authInstance;
}
