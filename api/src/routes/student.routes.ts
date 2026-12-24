import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  createStudentController,
  deactivateStudentController,
  getStudentByIdController,
  getStudentsController,
  updateStudentController,
} from "../controllers/student.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const studentRouter: Router = Router();

studentRouter.use(authenticate, authorize(USER_ROLES.ADMIN));

studentRouter.post("/", createStudentController);
studentRouter.get("/", getStudentsController);
studentRouter.get("/:id", getStudentByIdController);
studentRouter.patch("/:id", updateStudentController);
studentRouter.delete("/:id", deactivateStudentController);

export default studentRouter;
