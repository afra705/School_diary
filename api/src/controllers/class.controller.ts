import { Response } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  createClass,
  deleteClass,
  getAllClasses,
  getClassById,
  getClassesByTeacherId,
  isValidClassStatus,
  updateClass,
} from "../services/class.service";
import { CLASS_STATUSES, ClassStatus } from "../types/class.types";
import { AppError } from "../utils/app-error";

function handleClassError(res: Response, error: unknown): void {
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

export async function createClassController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const section = typeof body?.section === "string" ? body.section.trim() : "";
    const academicYear =
      typeof body?.academicYear === "string" ? body.academicYear.trim() : "";
    const classTeacherId =
      typeof body?.classTeacherId === "string"
        ? body.classTeacherId.trim()
        : undefined;
    const rawStatus = body?.status;

    if (!name || !section || !academicYear) {
      res.status(400).json({
        success: false,
        message: "name, section, and academicYear are required.",
      });
      return;
    }

    let status: ClassStatus | undefined;
    if (rawStatus !== undefined) {
      if (!isValidClassStatus(rawStatus)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${CLASS_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = rawStatus;
    }

    const created = await createClass({
      name,
      section,
      academicYear,
      classTeacherId: classTeacherId || undefined,
      status,
    });

    res.status(201).json({
      success: true,
      message: "Class created successfully.",
      data: created,
    });
  } catch (error: unknown) {
    handleClassError(res, error);
  }
}

export async function getAllClassesController(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const classes = await getAllClasses();
    res.status(200).json({
      success: true,
      data: classes,
    });
  } catch (error: unknown) {
    handleClassError(res, error);
  }
}

export async function getMyClassesController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.authUser) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const classes = await getClassesByTeacherId(req.authUser.id);
    res.status(200).json({
      success: true,
      data: classes,
    });
  } catch (error: unknown) {
    handleClassError(res, error);
  }
}

export async function getClassByIdController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Class id parameter is required.",
      });
      return;
    }

    const schoolClass = await getClassById(id);
    res.status(200).json({
      success: true,
      data: schoolClass,
    });
  } catch (error: unknown) {
    handleClassError(res, error);
  }
}

export async function updateClassController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Class id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const name =
      typeof body?.name === "string" ? body.name.trim() : undefined;
    const section =
      typeof body?.section === "string" ? body.section.trim() : undefined;
    const academicYear =
      typeof body?.academicYear === "string"
        ? body.academicYear.trim()
        : undefined;

    if (name === "" || section === "" || academicYear === "") {
      res.status(400).json({
        success: false,
        message: "name, section, and academicYear cannot be empty.",
      });
      return;
    }

    let status: ClassStatus | undefined;
    if (body?.status !== undefined) {
      if (!isValidClassStatus(body.status)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${CLASS_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = body.status;
    }

    let classTeacherId: string | null | undefined;
    if (body?.classTeacherId === null) {
      classTeacherId = null;
    } else if (typeof body?.classTeacherId === "string") {
      classTeacherId = body.classTeacherId.trim() || null;
    }

    const updated = await updateClass(id, {
      name,
      section,
      academicYear,
      classTeacherId,
      status,
    });

    res.status(200).json({
      success: true,
      message: "Class updated successfully.",
      data: updated,
    });
  } catch (error: unknown) {
    handleClassError(res, error);
  }
}

export async function deleteClassController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Class id parameter is required.",
      });
      return;
    }

    await deleteClass(id);
    res.status(200).json({
      success: true,
      message: "Class deleted successfully.",
    });
  } catch (error: unknown) {
    handleClassError(res, error);
  }
}
