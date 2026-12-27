import { Response } from "express";
import { isValidUserRole, USER_ROLES } from "../constants/roles";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  createHomework,
  deleteHomework,
  getHomeworkById,
  HomeworkActor,
  isValidHomeworkStatus,
  listHomeworks,
  updateHomework,
  updateHomeworkStatus,
} from "../services/homework.service";
import { HOMEWORK_STATUSES, HomeworkStatus } from "../types/homework.types";
import { AppError } from "../utils/app-error";

function handleHomeworkError(res: Response, error: unknown): void {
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

function getHomeworkActor(req: AuthenticatedRequest): HomeworkActor {
  if (!req.authUser || !isValidUserRole(req.authUser.role)) {
    throw new AppError("Unauthorized", 401);
  }

  return {
    userId: req.authUser.id,
    role: req.authUser.role,
  };
}

export async function createHomeworkController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getHomeworkActor(req);
    const body = req.body as Record<string, unknown> | undefined;

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";
    const subject =
      typeof body?.subject === "string" ? body.subject.trim() : "";
    const classId =
      typeof body?.classId === "string" ? body.classId.trim() : "";
    const teacherId =
      typeof body?.teacherId === "string" ? body.teacherId.trim() : undefined;
    const assignedDate =
      typeof body?.assignedDate === "string" ? body.assignedDate.trim() : "";
    const dueDate =
      typeof body?.dueDate === "string" ? body.dueDate.trim() : "";

    if (
      !title ||
      !description ||
      !subject ||
      !classId ||
      !assignedDate ||
      !dueDate
    ) {
      res.status(400).json({
        success: false,
        message:
          "title, description, subject, classId, assignedDate, and dueDate are required.",
      });
      return;
    }

    let status: HomeworkStatus | undefined;
    if (body?.status !== undefined) {
      if (!isValidHomeworkStatus(body.status)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${HOMEWORK_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = body.status;
    }

    const attachments = Array.isArray(body?.attachments)
      ? body.attachments.filter((item): item is string => typeof item === "string")
      : undefined;

    const created = await createHomework(actor, {
      title,
      description,
      subject,
      classId,
      teacherId: teacherId || undefined,
      assignedDate,
      dueDate,
      attachments,
      status,
    });

    res.status(201).json({
      success: true,
      message: "Homework created successfully.",
      data: created,
    });
  } catch (error: unknown) {
    handleHomeworkError(res, error);
  }
}

export async function listHomeworksController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getHomeworkActor(req);
    const classId =
      typeof req.query.classId === "string"
        ? req.query.classId.trim()
        : undefined;
    const teacherId =
      typeof req.query.teacherId === "string"
        ? req.query.teacherId.trim()
        : undefined;
    const subject =
      typeof req.query.subject === "string"
        ? req.query.subject.trim()
        : undefined;
    const date =
      typeof req.query.date === "string" ? req.query.date.trim() : undefined;
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : undefined;
    const studentId =
      typeof req.query.studentId === "string"
        ? req.query.studentId.trim()
        : undefined;

    let status: HomeworkStatus | undefined;
    if (typeof req.query.status === "string" && req.query.status.trim() !== "") {
      if (!isValidHomeworkStatus(req.query.status.trim())) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${HOMEWORK_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = req.query.status.trim() as HomeworkStatus;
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

    const result = await listHomeworks(actor, {
      classId: classId || undefined,
      teacherId:
        actor.role === USER_ROLES.ADMIN && teacherId ? teacherId : undefined,
      subject: subject || undefined,
      date: date || undefined,
      status,
      search: search || undefined,
      studentId: studentId || undefined,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error: unknown) {
    handleHomeworkError(res, error);
  }
}

export async function getHomeworkByIdController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getHomeworkActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Homework id parameter is required.",
      });
      return;
    }

    const homework = await getHomeworkById(actor, id);
    res.status(200).json({
      success: true,
      data: homework,
    });
  } catch (error: unknown) {
    handleHomeworkError(res, error);
  }
}

export async function updateHomeworkController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getHomeworkActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Homework id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const title =
      typeof body?.title === "string" ? body.title.trim() : undefined;
    const description =
      typeof body?.description === "string"
        ? body.description.trim()
        : undefined;
    const subject =
      typeof body?.subject === "string" ? body.subject.trim() : undefined;
    const classId =
      typeof body?.classId === "string" ? body.classId.trim() : undefined;
    const assignedDate =
      typeof body?.assignedDate === "string"
        ? body.assignedDate.trim()
        : undefined;
    const dueDate =
      typeof body?.dueDate === "string" ? body.dueDate.trim() : undefined;

    if (
      title === "" ||
      description === "" ||
      subject === "" ||
      classId === ""
    ) {
      res.status(400).json({
        success: false,
        message: "title, description, subject, and classId cannot be empty.",
      });
      return;
    }

    let status: HomeworkStatus | undefined;
    if (body?.status !== undefined) {
      if (!isValidHomeworkStatus(body.status)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${HOMEWORK_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = body.status;
    }

    const updated = await updateHomework(actor, id, {
      title,
      description,
      subject,
      classId,
      assignedDate,
      dueDate,
      status,
    });

    res.status(200).json({
      success: true,
      message: "Homework updated successfully.",
      data: updated,
    });
  } catch (error: unknown) {
    handleHomeworkError(res, error);
  }
}

export async function updateHomeworkStatusController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getHomeworkActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Homework id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!isValidHomeworkStatus(body?.status)) {
      res.status(400).json({
        success: false,
        message: `status must be one of: ${HOMEWORK_STATUSES.join(", ")}.`,
      });
      return;
    }

    const updated = await updateHomeworkStatus(actor, id, body.status);
    res.status(200).json({
      success: true,
      message: `Homework ${body.status} successfully.`,
      data: updated,
    });
  } catch (error: unknown) {
    handleHomeworkError(res, error);
  }
}

export async function deleteHomeworkController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getHomeworkActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Homework id parameter is required.",
      });
      return;
    }

    await deleteHomework(actor, id);
    res.status(200).json({
      success: true,
      message: "Homework deleted successfully.",
    });
  } catch (error: unknown) {
    handleHomeworkError(res, error);
  }
}
