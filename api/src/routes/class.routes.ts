import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  createClassController,
  deleteClassController,
  getAllClassesController,
  getClassByIdController,
  getMyClassesController,
  updateClassController,
} from "../controllers/class.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const classRouter: Router = Router();

classRouter.use(authenticate);

classRouter.get(
  "/my-classes",
  authorize(USER_ROLES.TEACHER),
  getMyClassesController
);

classRouter.post("/", authorize(USER_ROLES.ADMIN), createClassController);
classRouter.get("/", authorize(USER_ROLES.ADMIN), getAllClassesController);
classRouter.get("/:id", authorize(USER_ROLES.ADMIN), getClassByIdController);
classRouter.patch("/:id", authorize(USER_ROLES.ADMIN), updateClassController);
classRouter.delete("/:id", authorize(USER_ROLES.ADMIN), deleteClassController);

export default classRouter;
