import { Response } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  getParentsByStudentId,
  getStudentsByParentId,
  isValidParentRelation,
  linkParentToStudent,
  ParentStudentError,
  unlinkParentFromStudent,
} from "../services/parent-student.service";
import { PARENT_RELATIONS } from "../types/parent-student.types";

function handleControllerError(res: Response, error: unknown): void {
  if (error instanceof ParentStudentError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  const message = error instanceof Error ? error.message : "Internal server error";
  res.status(500).json({
    success: false,
    message,
  });
}

export async function linkParentStudentController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    const parentId = typeof body?.parentId === "string" ? body.parentId.trim() : "";
    const studentId =
      typeof body?.studentId === "string" ? body.studentId.trim() : "";
    const relation = body?.relation;

    if (!parentId || !studentId || !relation) {
      res.status(400).json({
        success: false,
        message: "parentId, studentId, and relation are required.",
      });
      return;
    }

    if (!isValidParentRelation(relation)) {
      res.status(400).json({
        success: false,
        message: `relation must be one of: ${PARENT_RELATIONS.join(", ")}.`,
      });
      return;
    }

    const created = await linkParentToStudent({
      parentId,
      studentId,
      relation,
    });

    res.status(201).json({
      success: true,
      message: "Parent linked to student successfully.",
      data: {
        id: created._id.toHexString(),
        parentId: created.parentId.toHexString(),
        studentId: created.studentId.toHexString(),
        relation: created.relation,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      },
    });
  } catch (error: unknown) {
    handleControllerError(res, error);
  }
}

export async function getMyChildrenController(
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

    const children = await getStudentsByParentId(req.authUser.id);

    res.status(200).json({
      success: true,
      data: children,
    });
  } catch (error: unknown) {
    handleControllerError(res, error);
  }
}

export async function getParentsByStudentController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawStudentId = req.params.studentId;
    const studentId = typeof rawStudentId === "string" ? rawStudentId.trim() : "";

    if (!studentId) {
      res.status(400).json({
        success: false,
        message: "studentId parameter is required.",
      });
      return;
    }

    const parents = await getParentsByStudentId(studentId);

    res.status(200).json({
      success: true,
      data: parents,
    });
  } catch (error: unknown) {
    handleControllerError(res, error);
  }
}

export async function unlinkParentStudentController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawId = req.params.id;
    const relationshipId = typeof rawId === "string" ? rawId.trim() : "";

    if (!relationshipId) {
      res.status(400).json({
        success: false,
        message: "Relationship id parameter is required.",
      });
      return;
    }

    await unlinkParentFromStudent(relationshipId);

    res.status(200).json({
      success: true,
      message: "Parent-student relationship removed successfully.",
    });
  } catch (error: unknown) {
    handleControllerError(res, error);
  }
}
