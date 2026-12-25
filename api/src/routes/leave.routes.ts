import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  cancelLeaveController,
  getLeaveByIdController,
  getLeaveSummaryController,
  listLeaveController,
  reviewLeaveController,
  submitLeaveController,
  updateLeaveController,
} from "../controllers/leave.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const leaveRouter: Router = Router();

leaveRouter.use(authenticate);

leaveRouter.get(
  "/summary",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  getLeaveSummaryController
);

leaveRouter.post(
  "/",
  authorize(USER_ROLES.STUDENT, USER_ROLES.PARENT),
  submitLeaveController
);

leaveRouter.get(
  "/",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  listLeaveController
);

leaveRouter.get(
  "/:id",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  getLeaveByIdController
);

leaveRouter.patch(
  "/:id",
  authorize(USER_ROLES.STUDENT, USER_ROLES.PARENT),
  updateLeaveController
);

leaveRouter.delete(
  "/:id",
  authorize(USER_ROLES.STUDENT, USER_ROLES.PARENT),
  cancelLeaveController
);

leaveRouter.patch(
  "/:id/review",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  reviewLeaveController
);

export default leaveRouter;
