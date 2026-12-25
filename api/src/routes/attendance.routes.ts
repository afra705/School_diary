import { Router } from "express";
import { USER_ROLES } from "../constants/roles";
import {
  getAttendanceByIdController,
  getAttendanceSummaryController,
  listAttendanceController,
  submitAttendanceController,
  updateAttendanceController,
} from "../controllers/attendance.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { authorize } from "../middlewares/role.middleware";

const attendanceRouter: Router = Router();

attendanceRouter.use(authenticate);

attendanceRouter.get(
  "/summary",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  getAttendanceSummaryController
);

attendanceRouter.post(
  "/",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  submitAttendanceController
);

attendanceRouter.get(
  "/",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  listAttendanceController
);

attendanceRouter.get(
  "/:id",
  authorize(
    USER_ROLES.ADMIN,
    USER_ROLES.TEACHER,
    USER_ROLES.STUDENT,
    USER_ROLES.PARENT
  ),
  getAttendanceByIdController
);

attendanceRouter.patch(
  "/:id",
  authorize(USER_ROLES.TEACHER, USER_ROLES.ADMIN),
  updateAttendanceController
);

export default attendanceRouter;
