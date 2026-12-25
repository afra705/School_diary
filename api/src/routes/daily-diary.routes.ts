import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  createDailyDiaryController,
  deleteDailyDiaryController,
  getDailyDiaryByIdController,
  listDailyDiariesController,
  updateDailyDiaryController,
} from "../controllers/daily-diary.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const dailyDiaryRouter: Router = Router();

dailyDiaryRouter.use(authenticate);

dailyDiaryRouter.post(
  "/",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  createDailyDiaryController
);

dailyDiaryRouter.get(
  "/",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  listDailyDiariesController
);

dailyDiaryRouter.get(
  "/:id",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  getDailyDiaryByIdController
);

dailyDiaryRouter.patch(
  "/:id",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  updateDailyDiaryController
);

dailyDiaryRouter.delete(
  "/:id",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  deleteDailyDiaryController
);

export default dailyDiaryRouter;
