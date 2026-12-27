import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  createHomeworkController,
  deleteHomeworkController,
  getHomeworkByIdController,
  listHomeworksController,
  updateHomeworkController,
  updateHomeworkStatusController,
} from "../controllers/homework.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const homeworkRouter: Router = Router();

homeworkRouter.use(authenticate);

homeworkRouter.post(
  "/",
  authorize(USER_ROLES.ADMIN, USER_ROLES.TEACHER),
  createHomeworkController
);

homeworkRouter.get(
  "/",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  listHomeworksController
);

homeworkRouter.get(
  "/:id",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  getHomeworkByIdController
);

homeworkRouter.patch(
  "/:id/status",
  authorize(USER_ROLES.ADMIN, USER_ROLES.TEACHER),
  updateHomeworkStatusController
);

homeworkRouter.patch(
  "/:id",
  authorize(USER_ROLES.ADMIN, USER_ROLES.TEACHER),
  updateHomeworkController
);

homeworkRouter.delete(
  "/:id",
  authorize(USER_ROLES.ADMIN, USER_ROLES.TEACHER),
  deleteHomeworkController
);

export default homeworkRouter;
