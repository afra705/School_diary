import { Response } from "express";
import { isValidUserRole, USER_ROLES } from "../constants/roles";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  createDailyDiary,
  deleteDailyDiary,
  DiaryActor,
  getDailyDiaryById,
  listDailyDiaries,
  updateDailyDiary,
} from "../services/daily-diary.service";
import { AppError } from "../utils/app-error";

function handleDiaryError(res: Response, error: unknown): void {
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

function getDiaryActor(req: AuthenticatedRequest): DiaryActor {
  if (!req.authUser || !isValidUserRole(req.authUser.role)) {
    throw new AppError("Unauthorized", 401);
  }

  return {
    userId: req.authUser.id,
    role: req.authUser.role,
  };
}

export async function createDailyDiaryController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getDiaryActor(req);
    const body = req.body as Record<string, unknown> | undefined;

    const classId =
      typeof body?.classId === "string" ? body.classId.trim() : "";
    const diaryDate =
      typeof body?.diaryDate === "string" ? body.diaryDate.trim() : "";
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : "";

    if (!classId || !diaryDate || !title || !description) {
      res.status(400).json({
        success: false,
        message: "classId, diaryDate, title, and description are required.",
      });
      return;
    }

    const created = await createDailyDiary(actor, {
      classId,
      diaryDate,
      title,
      description,
    });

    res.status(201).json({
      success: true,
      message: "Daily diary entry created successfully.",
      data: created,
    });
  } catch (error: unknown) {
    handleDiaryError(res, error);
  }
}

export async function listDailyDiariesController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getDiaryActor(req);
    const classId =
      typeof req.query.classId === "string"
        ? req.query.classId.trim()
        : undefined;
    const date =
      typeof req.query.date === "string" ? req.query.date.trim() : undefined;
    const teacherId =
      typeof req.query.teacherId === "string"
        ? req.query.teacherId.trim()
        : undefined;
    const studentId =
      typeof req.query.studentId === "string"
        ? req.query.studentId.trim()
        : undefined;

    const entries = await listDailyDiaries(actor, {
      classId: classId || undefined,
      date: date || undefined,
      teacherId:
        actor.role === USER_ROLES.ADMIN && teacherId ? teacherId : undefined,
      studentId: studentId || undefined,
    });

    res.status(200).json({
      success: true,
      data: entries,
    });
  } catch (error: unknown) {
    handleDiaryError(res, error);
  }
}

export async function getDailyDiaryByIdController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getDiaryActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Diary id parameter is required.",
      });
      return;
    }

    const entry = await getDailyDiaryById(actor, id);
    res.status(200).json({
      success: true,
      data: entry,
    });
  } catch (error: unknown) {
    handleDiaryError(res, error);
  }
}

export async function updateDailyDiaryController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getDiaryActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Diary id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const classId =
      typeof body?.classId === "string" ? body.classId.trim() : undefined;
    const diaryDate =
      typeof body?.diaryDate === "string" ? body.diaryDate.trim() : undefined;
    const title =
      typeof body?.title === "string" ? body.title.trim() : undefined;
    const description =
      typeof body?.description === "string"
        ? body.description.trim()
        : undefined;

    if (
      classId === "" ||
      diaryDate === "" ||
      title === "" ||
      description === ""
    ) {
      res.status(400).json({
        success: false,
        message:
          "classId, diaryDate, title, and description cannot be empty.",
      });
      return;
    }

    const updated = await updateDailyDiary(actor, id, {
      classId,
      diaryDate,
      title,
      description,
    });

    res.status(200).json({
      success: true,
      message: "Daily diary entry updated successfully.",
      data: updated,
    });
  } catch (error: unknown) {
    handleDiaryError(res, error);
  }
}

export async function deleteDailyDiaryController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const actor = getDiaryActor(req);
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Diary id parameter is required.",
      });
      return;
    }

    await deleteDailyDiary(actor, id);
    res.status(200).json({
      success: true,
      message: "Daily diary entry deleted successfully.",
    });
  } catch (error: unknown) {
    handleDiaryError(res, error);
  }
}
