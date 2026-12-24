import { fromNodeHeaders } from "better-auth/node";
import { NextFunction, Request, Response } from "express";
import { AuthInstance, getAuth } from "../config/auth";

type AuthSessionResult = NonNullable<
  Awaited<ReturnType<AuthInstance["api"]["getSession"]>>
>;

export interface AuthenticatedRequest extends Request {
  authUser?: AuthSessionResult["user"];
  authSession?: AuthSessionResult["session"];
}

export async function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const session = await getAuth().api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    req.authUser = session.user;
    req.authSession = session.session;
    next();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    res.status(401).json({
      success: false,
      message: `Authentication failed: ${message}`,
    });
  }
}

export const requireAuth = authenticate;
