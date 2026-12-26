import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  approveStudentController,
  assignStudentAcademicController,
  createStudentController,
  deactivateStudentController,
  getPendingStudentsController,
  getStudentByIdController,
  getStudentMeController,
  getStudentsByClassController,
  getStudentsController,
  updateStudentController,
  updateStudentStatusController,
} from "../controllers/student.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const studentRouter: Router = Router();

studentRouter.use(authenticate);

studentRouter.get(
  "/me",
  authorize(USER_ROLES.STUDENT),
  getStudentMeController
);

studentRouter.get(
  "/pending",
  authorize(USER_ROLES.ADMIN),
  getPendingStudentsController
);

studentRouter.get(
  "/class/:classId",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  getStudentsByClassController
);

studentRouter.post("/", authorize(USER_ROLES.ADMIN), createStudentController);
studentRouter.get("/", authorize(USER_ROLES.ADMIN), getStudentsController);
studentRouter.get("/:id", authorize(USER_ROLES.ADMIN), getStudentByIdController);
studentRouter.patch(
  "/:id/assignment",
  authorize(USER_ROLES.ADMIN),
  assignStudentAcademicController
);
studentRouter.patch(
  "/:id/approve",
  authorize(USER_ROLES.ADMIN),
  approveStudentController
);
studentRouter.patch(
  "/:id/status",
  authorize(USER_ROLES.ADMIN),
  updateStudentStatusController
);
studentRouter.patch("/:id", authorize(USER_ROLES.ADMIN), updateStudentController);
studentRouter.delete(
  "/:id",
  authorize(USER_ROLES.ADMIN),
  deactivateStudentController
);

export default studentRouter;
