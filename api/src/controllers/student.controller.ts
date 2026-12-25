import { Response } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  createStudent,
  deactivateStudent,
  getStudentById,
  getStudents,
  getStudentsByClassId,
  isValidStudentGender,
  isValidStudentStatus,
  updateStudent,
} from "../services/student.service";
import {
  STUDENT_GENDERS,
  STUDENT_STATUSES,
  StudentStatus,
} from "../types/student.types";
import { AppError } from "../utils/app-error";

function handleStudentError(res: Response, error: unknown): void {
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

function parseDateValue(value: unknown, fieldName: string): Date {
  if (typeof value !== "string" && !(value instanceof Date)) {
    throw new AppError(`Invalid ${fieldName}.`, 400);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(`Invalid ${fieldName} date format.`, 400);
  }

  return parsed;
}

function parseRollNumber(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError("rollNumber must be a positive integer.", 400);
  }

  return num;
}

export async function createStudentController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const studentId =
      typeof body?.studentId === "string" ? body.studentId.trim() : "";
    const classId =
      typeof body?.classId === "string" ? body.classId.trim() : "";
    const address =
      typeof body?.address === "string" ? body.address.trim() : undefined;

    if (
      !name ||
      !email ||
      !password ||
      !studentId ||
      !body?.dateOfBirth ||
      !body?.gender ||
      !classId ||
      body?.rollNumber === undefined
    ) {
      res.status(400).json({
        success: false,
        message:
          "name, email, password, studentId, dateOfBirth, gender, classId, and rollNumber are required.",
      });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({
        success: false,
        message: "password must be at least 8 characters long.",
      });
      return;
    }

    if (!isValidStudentGender(body.gender)) {
      res.status(400).json({
        success: false,
        message: `gender must be one of: ${STUDENT_GENDERS.join(", ")}.`,
      });
      return;
    }

    const dateOfBirth = parseDateValue(body.dateOfBirth, "dateOfBirth");
    const admissionDate = body.admissionDate
      ? parseDateValue(body.admissionDate, "admissionDate")
      : new Date();
    const rollNumber = parseRollNumber(body.rollNumber);

    const created = await createStudent({
      name,
      email,
      password,
      studentId,
      dateOfBirth,
      gender: body.gender,
      classId,
      rollNumber,
      address: address || undefined,
      admissionDate,
    });

    res.status(201).json({
      success: true,
      message: "Student created successfully.",
      data: created,
    });
  } catch (error: unknown) {
    handleStudentError(res, error);
  }
}

export async function getStudentsController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawPage = req.query.page;
    const rawLimit = req.query.limit;

    const page =
      typeof rawPage === "string" && rawPage.trim() !== ""
        ? Number(rawPage)
        : 1;
    const limit =
      typeof rawLimit === "string" && rawLimit.trim() !== ""
        ? Number(rawLimit)
        : 10;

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

    const result = await getStudents(page, limit);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error: unknown) {
    handleStudentError(res, error);
  }
}

export async function getStudentByIdController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Student id parameter is required.",
      });
      return;
    }

    const student = await getStudentById(id);
    res.status(200).json({
      success: true,
      data: student,
    });
  } catch (error: unknown) {
    handleStudentError(res, error);
  }
}

export async function getStudentsByClassController(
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

    const rawClassId = req.params.classId;
    const classId = typeof rawClassId === "string" ? rawClassId.trim() : "";

    if (!classId) {
      res.status(400).json({
        success: false,
        message: "classId parameter is required.",
      });
      return;
    }

    const students = await getStudentsByClassId(
      { userId: req.authUser.id, role: req.authUser.role ?? "" },
      classId
    );
    res.status(200).json({
      success: true,
      data: students,
    });
  } catch (error: unknown) {
    handleStudentError(res, error);
  }
}

export async function updateStudentController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Student id parameter is required.",
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const name =
      typeof body?.name === "string" ? body.name.trim() : undefined;
    const classId =
      typeof body?.classId === "string" ? body.classId.trim() : undefined;
    const address =
      typeof body?.address === "string" ? body.address.trim() : undefined;

    if (name === "" || classId === "") {
      res.status(400).json({
        success: false,
        message: "name and classId cannot be empty.",
      });
      return;
    }

    const dateOfBirth =
      body?.dateOfBirth !== undefined
        ? parseDateValue(body.dateOfBirth, "dateOfBirth")
        : undefined;
    const admissionDate =
      body?.admissionDate !== undefined
        ? parseDateValue(body.admissionDate, "admissionDate")
        : undefined;
    const rollNumber =
      body?.rollNumber !== undefined
        ? parseRollNumber(body.rollNumber)
        : undefined;

    let gender = undefined;
    if (body?.gender !== undefined) {
      if (!isValidStudentGender(body.gender)) {
        res.status(400).json({
          success: false,
          message: `gender must be one of: ${STUDENT_GENDERS.join(", ")}.`,
        });
        return;
      }
      gender = body.gender;
    }

    let status: StudentStatus | undefined;
    if (body?.status !== undefined) {
      if (!isValidStudentStatus(body.status)) {
        res.status(400).json({
          success: false,
          message: `status must be one of: ${STUDENT_STATUSES.join(", ")}.`,
        });
        return;
      }
      status = body.status;
    }

    const updated = await updateStudent(id, {
      name,
      dateOfBirth,
      gender,
      classId,
      rollNumber,
      address,
      admissionDate,
      status,
    });

    res.status(200).json({
      success: true,
      message: "Student updated successfully.",
      data: updated,
    });
  } catch (error: unknown) {
    handleStudentError(res, error);
  }
}

export async function deactivateStudentController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = typeof rawId === "string" ? rawId.trim() : "";

    if (!id) {
      res.status(400).json({
        success: false,
        message: "Student id parameter is required.",
      });
      return;
    }

    const deactivated = await deactivateStudent(id);
    res.status(200).json({
      success: true,
      message: "Student deactivated successfully.",
      data: deactivated,
    });
  } catch (error: unknown) {
    handleStudentError(res, error);
  }
}
