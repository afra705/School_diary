import { Response, Router } from "express";
import { USER_ROLES } from "../constants/roles";
import { AuthenticatedRequest, authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const testRouter: Router = Router();

testRouter.get(
  "/admin",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Admin access granted",
    });
  }
);

testRouter.get(
  "/teacher",
  authenticate,
  authorize(USER_ROLES.TEACHER),
  (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Teacher access granted",
    });
  }
);

testRouter.get(
  "/student",
  authenticate,
  authorize(USER_ROLES.STUDENT),
  (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Student access granted",
    });
  }
);

testRouter.get(
  "/parent",
  authenticate,
  authorize(USER_ROLES.PARENT),
  (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Parent access granted",
    });
  }
);

testRouter.get(
  "/activity-coordinator",
  authenticate,
  authorize(USER_ROLES.ACTIVITY_COORDINATOR),
  (_req: AuthenticatedRequest, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Activity Coordinator access granted",
    });
  }
);

export default testRouter;
