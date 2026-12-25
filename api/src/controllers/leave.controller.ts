import { Response } from "express";
import { isValidUserRole, USER_ROLES } from "../constants/roles";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  cancelPendingLeaveApplication,
  getLeaveApplicationById,
  getLeaveApplicationSummary,
  isValidLeaveStatus,
  LeaveActor,
  listLeaveApplications,
  reviewLeaveApplication,
  submitLeaveApplication,
  updatePendingLeaveApplication,
} from "../services/leave.service";
import { LEAVE_STATUSES, LeaveStatus } from "../types/leave.types";
import { AppError } from "../utils/app-error";

function handleLeaveError(res: Response, error: unknown): void {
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

function getLeaveActor(req: AuthenticatedRequest): LeaveActor {
  if (!req.authUser || !isValidUserRole(req.authUser.role)) {
    throw new AppError("Unauthorized", 401);
  }

  return {
    userId: req.authUser.id,
    role: req.authUser.role,
  };
}

export async function submitLeaveController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getLeaveActor(req);
    const body = req.body as Record<string, unknown> | undefined;

    const studentId =
      typeof body?.studentId === "string" ? body.studentId.trim() : undefined;
    const startDate =
      typeof body?.startDate === "string" ? body.startDate.trim() : "";
    const endDate =
      typeof body?.endDate === "string" ? body.endDate.trim() : "";
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description : undefined;
    const supportingDocumentUrl =
      typeof body?.supportingDocumentUrl === "string"
        ? body.supportingDocumentUrl
        : undefined;

    if (!startDate || !endDate || !reason) {
      res.status(400).json({
        success: false,
        message: "startDate, endDate, and reason are required.",
      });
      return;
    }

    const created = await submitLeaveApplication(actor, {
      studentId: studentId || undefined,
      startDate,
      endDate,
      reason,
      description,
      supportingDocumentUrl,
    });

    res.status(201).json({
      success: true,
      message: "Leave application submitted successfully.",
      data: created,
    });
  } catch (error: unknown) {
    handleLeaveError(res, error);
  }
}

export async function listLeaveController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getLeaveActor(req);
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
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;

    let status: LeaveStatus | undefined;
    if (typeof req.query.status === "string" && req.query.status.trim() !== "") {
      if (!isValidLeaveStatus(req.query.status.trim())) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${LEAVE_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = req.query.status.trim() as LeaveStatus;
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

    const result = await listLeaveApplications(actor, {
      classId: classId || undefined,
      studentId: studentId || undefined,
      date: date || undefined,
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
    handleLeaveError(res, error);
  }
}

export async function getLeaveByIdController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getLeaveActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Leave application id parameter is required.",
      });
      return;
    }

    const item = await getLeaveApplicationById(actor, id);
    res.status(200).json({
      success: true,
      data: item,
    });
  } catch (error: unknown) {
    handleLeaveError(res, error);
  }
}

export async function updateLeaveController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getLeaveActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Leave application id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const startDate =
      typeof body?.startDate === "string" ? body.startDate.trim() : undefined;
    const endDate =
      typeof body?.endDate === "string" ? body.endDate.trim() : undefined;
    const reason =
      typeof body?.reason === "string" ? body.reason.trim() : undefined;
    const description =
      typeof body?.description === "string" ? body.description : undefined;
    const supportingDocumentUrl =
      typeof body?.supportingDocumentUrl === "string"
        ? body.supportingDocumentUrl
        : undefined;

    if (reason === "") {
      res.status(400).json({
        success: false,
        message: "reason cannot be empty.",
      });
      return;
    }

    const updated = await updatePendingLeaveApplication(actor, id, {
      startDate,
      endDate,
      reason,
      description,
      supportingDocumentUrl,
    });

    res.status(200).json({
      success: true,
      message: "Leave application updated successfully.",
      data: updated,
    });
  } catch (error: unknown) {
    handleLeaveError(res, error);
  }
}

export async function cancelLeaveController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getLeaveActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Leave application id parameter is required.",
      });
      return;
    }

    await cancelPendingLeaveApplication(actor, id);
    res.status(200).json({
      success: true,
      message: "Leave application cancelled successfully.",
    });
  } catch (error: unknown) {
    handleLeaveError(res, error);
  }
}

export async function reviewLeaveController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getLeaveActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Leave application id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const status = body?.status;
    const reviewNote =
      typeof body?.reviewNote === "string" ? body.reviewNote : undefined;

    if (status !== "approved" && status !== "rejected") {
      res.status(400).json({
        success: false,
        message: 'status must be either "approved" or "rejected".',
      });
      return;
    }

    const reviewed = await reviewLeaveApplication(actor, id, {
      status,
      reviewNote,
    });

    res.status(200).json({
      success: true,
      message: `Leave application ${status}.`,
      data: reviewed,
    });
  } catch (error: unknown) {
    handleLeaveError(res, error);
  }
}

export async function getLeaveSummaryController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getLeaveActor(req);
    const classId =
      typeof req.query.classId === "string"
        ? req.query.classId.trim()
        : undefined;
    const studentId =
      typeof req.query.studentId === "string"
        ? req.query.studentId.trim()
        : undefined;

    const summary = await getLeaveApplicationSummary(actor, {
      classId: classId || undefined,
      studentId: studentId || undefined,
    });

    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error: unknown) {
    handleLeaveError(res, error);
  }
}
