import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  getMyChildrenController,
  getParentsByStudentController,
  linkParentStudentController,
  unlinkParentStudentController,
} from "../controllers/parent-student.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const parentStudentRouter: Router = Router();

parentStudentRouter.post(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  linkParentStudentController
);

parentStudentRouter.get(
  "/my-children",
  authenticate,
  authorize(USER_ROLES.PARENT),
  getMyChildrenController
);

parentStudentRouter.get(
  "/student/:studentId/parents",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  getParentsByStudentController
);

parentStudentRouter.delete(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  unlinkParentStudentController
);

export default parentStudentRouter;
