import { NextFunction, Response } from "express";
import { UserRole } from "../constants/roles";
import { AuthenticatedRequest } from "./auth.middleware";

export function authorize(...allowedRoles: UserRole[]) {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const userRole = req.authUser.role;
    const hasPermission =
      typeof userRole === "string" &&
      allowedRoles.some((allowedRole) => allowedRole === userRole);

    if (!hasPermission) {
      res.status(403).json({
        success: false,
        message: "Forbidden: insufficient permissions",
      });
      return;
    }

    next();
  };
}
