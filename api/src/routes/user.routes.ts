import { Response, Router } from "express";
import { isValidUserRole, USER_ROLES, UserRole } from "../constants/roles";
import { AuthenticatedRequest, authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";
import { getUsersCollection } from "../services/user.service";

const userRouter: Router = Router();

userRouter.get(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const rawRole =
        typeof req.query.role === "string" ? req.query.role.trim() : "";

      const filter: { role?: UserRole } = {};
      if (rawRole) {
        if (!isValidUserRole(rawRole)) {
          res.status(400).json({
            success: false,
            message: "Invalid role filter.",
          });
          return;
        }
        filter.role = rawRole;
      }

      const users = await getUsersCollection()
        .find(filter, {
          projection: {
            name: 1,
            email: 1,
            role: 1,
            status: 1,
          },
        })
        .sort({ name: 1 })
        .toArray();

      res.status(200).json({
        success: true,
        data: users.map((u) => ({
          id: u._id.toHexString(),
          name: u.name,
          email: u.email,
          role: u.role,
          status: u.status ?? "active",
        })),
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to load users.";
      res.status(500).json({
        success: false,
        message,
      });
    }
  }
);

export default userRouter;
