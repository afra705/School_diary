import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  createClassController,
  deleteClassController,
  getAllClassesController,
  getClassByIdController,
  updateClassController,
} from "../controllers/class.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const classRouter: Router = Router();

classRouter.use(authenticate, authorize(USER_ROLES.ADMIN));

classRouter.post("/", createClassController);
classRouter.get("/", getAllClassesController);
classRouter.get("/:id", getClassByIdController);
classRouter.patch("/:id", updateClassController);
classRouter.delete("/:id", deleteClassController);

export default classRouter;
