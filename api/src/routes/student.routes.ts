import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  createStudentController,
  deactivateStudentController,
  getStudentByIdController,
  getStudentsByClassController,
  getStudentsController,
  updateStudentController,
} from "../controllers/student.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const studentRouter: Router = Router();

studentRouter.use(authenticate);

studentRouter.get(
  "/class/:classId",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  getStudentsByClassController
);

studentRouter.post("/", authorize(USER_ROLES.ADMIN), createStudentController);
studentRouter.get("/", authorize(USER_ROLES.ADMIN), getStudentsController);
studentRouter.get("/:id", authorize(USER_ROLES.ADMIN), getStudentByIdController);
studentRouter.patch("/:id", authorize(USER_ROLES.ADMIN), updateStudentController);
studentRouter.delete("/:id", authorize(USER_ROLES.ADMIN), deactivateStudentController);

export default studentRouter;
