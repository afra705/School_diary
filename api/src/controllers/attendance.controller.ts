import { Response } from "express";
import { isValidUserRole, USER_ROLES } from "../constants/roles";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  AttendanceActor,
  getAttendanceById,
  getAttendanceSummary,
  isValidAttendanceStatus,
  listAttendance,
  submitClassAttendance,
  updateAttendance,
} from "../services/attendance.service";
import {
  ATTENDANCE_STATUSES,
  AttendanceEntryInput,
  AttendanceStatus,
} from "../types/attendance.types";
import { AppError } from "../utils/app-error";

function handleAttendanceError(res: Response, error: unknown): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  const message =
    error instanceof Error ? error.message : "Internal server error";
  res.status(500).json({
    success: false,
    message,
  });
}

function getAttendanceActor(req: AuthenticatedRequest): AttendanceActor {
  if (!req.authUser || !isValidUserRole(req.authUser.role)) {
    throw new AppError("Unauthorized", 401);
  }

  return {
    userId: req.authUser.id,
    role: req.authUser.role,
  };
}

export async function submitAttendanceController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getAttendanceActor(req);
    const body = req.body as Record<string, unknown> | undefined;

    const classId =
      typeof body?.classId === "string" ? body.classId.trim() : "";
    const attendanceDate =
      typeof body?.attendanceDate === "string"
        ? body.attendanceDate.trim()
        : "";
    const rawEntries = body?.entries;

    if (!classId || !attendanceDate || !Array.isArray(rawEntries)) {
      res.status(400).json({
        success: false,
        message: "classId, attendanceDate, and entries array are required.",
      });
      return;
    }

    const entries: AttendanceEntryInput[] = [];
    for (const item of rawEntries) {
      const record = item as Record<string, unknown> | null;
      const studentId =
        typeof record?.studentId === "string" ? record.studentId.trim() : "";
      const status = record?.status;
      const remarks =
        typeof record?.remarks === "string" ? record.remarks.trim() : undefined;

      if (!studentId || !isValidAttendanceStatus(status)) {
        res.status(400).json({
          success: false,
          message: `Each entry requires a valid studentId and status (${ATTENDANCE_STATUSES.join(", ")}).`,
        });
        return;
      }

      entries.push({ studentId, status, remarks });
    }

    const created = await submitClassAttendance(actor, {
      classId,
      attendanceDate,
      entries,
    });

    res.status(201).json({
      success: true,
      message: "Attendance submitted successfully.",
      data: created,
    });
  } catch (error: unknown) {
    handleAttendanceError(res, error);
  }
}

export async function listAttendanceController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getAttendanceActor(req);
    const classId =
      typeof req.query.classId === "string"
        ? req.query.classId.trim()
        : undefined;
    const studentId =
      typeof req.query.studentId === "string"
        ? req.query.studentId.trim()
        : undefined;
    const teacherId =
      typeof req.query.teacherId === "string"
        ? req.query.teacherId.trim()
        : undefined;
    const date =
      typeof req.query.date === "string" ? req.query.date.trim() : undefined;
    const startDate =
      typeof req.query.startDate === "string"
        ? req.query.startDate.trim()
        : undefined;
    const endDate =
      typeof req.query.endDate === "string"
        ? req.query.endDate.trim()
        : undefined;
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;

    let status: AttendanceStatus | undefined;
    if (typeof req.query.status === "string" && req.query.status.trim() !== "") {
      if (!isValidAttendanceStatus(req.query.status.trim())) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${ATTENDANCE_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = req.query.status.trim() as AttendanceStatus;
    }

    const page =
      typeof req.query.page === "string" && req.query.page.trim() !== ""
        ? Number(req.query.page)
        : 1;
    const limit =
      typeof req.query.limit === "string" && req.query.limit.trim() !== ""
        ? Number(req.query.limit)
        : 20;

    if (!Number.isInteger(page) || page < 1) {
      res.status(400).json({
        success: false,
        message: "page must be a positive integer.",
      });
      return;
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      res.status(400).json({
        success: false,
        message: "limit must be an integer between 1 and 100.",
      });
      return;
    }

    const result = await listAttendance(actor, {
      classId: classId || undefined,
      studentId: studentId || undefined,
      teacherId:
        actor.role === USER_ROLES.ADMIN && teacherId ? teacherId : undefined,
      date: date || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      status,
      search: search || undefined,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error: unknown) {
    handleAttendanceError(res, error);
  }
}

export async function getAttendanceByIdController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getAttendanceActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Attendance id parameter is required.",
      });
      return;
    }

    const record = await getAttendanceById(actor, id);
    res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error: unknown) {
    handleAttendanceError(res, error);
  }
}

export async function updateAttendanceController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getAttendanceActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Attendance id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    let status: AttendanceStatus | undefined;
    if (body?.status !== undefined) {
      if (!isValidAttendanceStatus(body.status)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${ATTENDANCE_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = body.status;
    }

    const remarks =
      typeof body?.remarks === "string" ? body.remarks : undefined;

    if (status === undefined && remarks === undefined) {
      res.status(400).json({
        success: false,
        message: "At least status or remarks must be provided.",
      });
      return;
    }

    const updated = await updateAttendance(actor, id, { status, remarks });
    res.status(200).json({
      success: true,
      message: "Attendance record updated successfully.",
      data: updated,
    });
  } catch (error: unknown) {
    handleAttendanceError(res, error);
  }
}

export async function getAttendanceSummaryController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getAttendanceActor(req);
    const classId =
      typeof req.query.classId === "string"
        ? req.query.classId.trim()
        : undefined;
    const studentId =
      typeof req.query.studentId === "string"
        ? req.query.studentId.trim()
        : undefined;
    const date =
      typeof req.query.date === "string" ? req.query.date.trim() : undefined;
    const startDate =
      typeof req.query.startDate === "string"
        ? req.query.startDate.trim()
        : undefined;
    const endDate =
      typeof req.query.endDate === "string"
        ? req.query.endDate.trim()
        : undefined;

    const summary = await getAttendanceSummary(actor, {
      classId: classId || undefined,
      studentId: studentId || undefined,
      date: date || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });

    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error: unknown) {
    handleAttendanceError(res, error);
  }
}
