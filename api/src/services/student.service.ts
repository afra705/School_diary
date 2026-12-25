import { Collection, MongoServerError, ObjectId, WithId } from "mongodb";
import { getAuth } from "../config/auth";
import { getDB } from "../config/db";
import { USER_ROLES } from "../constants/roles";
import {
  CreateStudentInput,
  PaginatedStudentsResult,
  STUDENT_GENDERS,
  STUDENT_STATUSES,
  StudentGender,
  StudentProfile,
  StudentResponse,
  StudentStatus,
  UpdateStudentInput,
} from "../types/student.types";
import { AppError, parseObjectId } from "../utils/app-error";
import { getClassesCollection } from "./class.service";
import { getUsersCollection } from "./user.service";

const STUDENTS_COLLECTION = "students";
const ACCOUNTS_COLLECTION = "account";

let indexesEnsured = false;

export function getStudentsCollection(): Collection<StudentProfile> {
  return getDB().collection<StudentProfile>(STUDENTS_COLLECTION);
}

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const collection = getStudentsCollection();
  await collection.createIndex(
    { studentId: 1 },
    { unique: true, name: "unique_student_admission_id" }
  );
  await collection.createIndex(
    { userId: 1 },
    { unique: true, name: "unique_student_user_id" }
  );
  await collection.createIndex(
    { classId: 1, rollNumber: 1, status: 1 },
    { name: "idx_student_class_roll" }
  );
  indexesEnsured = true;
}

export function isValidStudentGender(value: unknown): value is StudentGender {
  return (
    typeof value === "string" &&
    STUDENT_GENDERS.some((gender) => gender === value)
  );
}

export function isValidStudentStatus(value: unknown): value is StudentStatus {
  return (
    typeof value === "string" &&
    STUDENT_STATUSES.some((status) => status === value)
  );
}

function toStudentResponse(doc: WithId<StudentProfile>): StudentResponse {
  return {
    id: doc._id.toHexString(),
    userId: doc.userId.toHexString(),
    studentId: doc.studentId,
    name: doc.name,
    dateOfBirth: doc.dateOfBirth,
    gender: doc.gender,
    classId: doc.classId.toHexString(),
    rollNumber: doc.rollNumber,
    address: doc.address,
    admissionDate: doc.admissionDate,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function validateActiveClass(classId: string): Promise<ObjectId> {
  const classObjectId = parseObjectId(classId, "classId");
  const schoolClass = await getClassesCollection().findOne(
    { _id: classObjectId },
    { projection: { status: 1, academicYear: 1 } }
  );

  if (!schoolClass) {
    throw new AppError("Assigned class not found.", 404);
  }

  if (schoolClass.status !== "active") {
    throw new AppError(
      "Cannot assign student to an inactive class.",
      400
    );
  }

  return classObjectId;
}

async function ensureUniqueRollNumber(
  classObjectId: ObjectId,
  rollNumber: number,
  excludeStudentObjectId?: ObjectId
): Promise<void> {
  const query: {
    classId: ObjectId;
    rollNumber: number;
    status: StudentStatus;
    _id?: { $ne: ObjectId };
  } = {
    classId: classObjectId,
    rollNumber,
    status: "active",
  };

  if (excludeStudentObjectId) {
    query._id = { $ne: excludeStudentObjectId };
  }

  const duplicateRoll = await getStudentsCollection().findOne(query, {
    projection: { _id: 1 },
  });

  if (duplicateRoll) {
    throw new AppError(
      "Roll number already exists in this class for this academic year.",
      409
    );
  }
}

async function cleanupFailedAuthUser(userId: ObjectId): Promise<void> {
  await Promise.allSettled([
    getDB().collection(ACCOUNTS_COLLECTION).deleteMany({ userId }),
    getUsersCollection().deleteOne({ _id: userId }),
  ]);
}

export async function createStudent(
  input: CreateStudentInput
): Promise<StudentResponse> {
  await ensureIndexes();

  const classObjectId = await validateActiveClass(input.classId);

  const studentsCollection = getStudentsCollection();
  const existingAdmission = await studentsCollection.findOne(
    { studentId: input.studentId },
    { projection: { _id: 1 } }
  );

  if (existingAdmission) {
    throw new AppError(
      "A student with this admission studentId already exists.",
      409
    );
  }

  await ensureUniqueRollNumber(classObjectId, input.rollNumber);

  const existingEmail = await getUsersCollection().findOne(
    { email: input.email.toLowerCase() },
    { projection: { _id: 1 } }
  );

  if (existingEmail) {
    throw new AppError("A user with this email already exists.", 409);
  }

  const createdAuthResult = await getAuth().api.createUser({
    body: {
      email: input.email,
      password: input.password,
      name: input.name,
      role: USER_ROLES.STUDENT,
      data: {
        status: "active",
      },
    },
  });

  if (!createdAuthResult?.user?.id) {
    throw new AppError("Failed to create student user account.", 500);
  }

  const userObjectId = parseObjectId(createdAuthResult.user.id, "userId");
  const now = new Date();
  const profileDoc: StudentProfile = {
    userId: userObjectId,
    studentId: input.studentId,
    name: input.name,
    dateOfBirth: input.dateOfBirth,
    gender: input.gender,
    classId: classObjectId,
    rollNumber: input.rollNumber,
    address: input.address,
    admissionDate: input.admissionDate,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await studentsCollection.insertOne(profileDoc);
    return toStudentResponse({ _id: result.insertedId, ...profileDoc });
  } catch (error: unknown) {
    await cleanupFailedAuthUser(userObjectId);

    if (error instanceof MongoServerError && error.code === 11000) {
      throw new AppError(
        "Duplicate student admission ID or user account.",
        409
      );
    }

    throw error;
  }
}

export async function getStudents(
  page: number,
  limit: number
): Promise<PaginatedStudentsResult> {
  await ensureIndexes();

  const safePage = page > 0 ? page : 1;
  const safeLimit = limit > 0 ? Math.min(limit, 100) : 10;
  const skip = (safePage - 1) * safeLimit;

  const collection = getStudentsCollection();
  const [docs, total] = await Promise.all([
    collection
      .find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .toArray(),
    collection.countDocuments(),
  ]);

  return {
    items: docs.map(toStudentResponse),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function getStudentById(id: string): Promise<StudentResponse> {
  await ensureIndexes();

  const studentObjectId = parseObjectId(id, "student id");
  const student = await getStudentsCollection().findOne({
    _id: studentObjectId,
  });

  if (!student) {
    throw new AppError("Student not found.", 404);
  }

  return toStudentResponse(student);
}

export async function getStudentsByClassId(
  actor: { userId: string; role: string },
  classId: string
): Promise<StudentResponse[]> {
  await ensureIndexes();

  const classObjectId = parseObjectId(classId, "classId");
  const schoolClass = await getClassesCollection().findOne(
    { _id: classObjectId },
    { projection: { classTeacherId: 1, status: 1 } }
  );

  if (!schoolClass) {
    throw new AppError("Class not found.", 404);
  }

  if (actor.role === USER_ROLES.TEACHER) {
    const teacherObjectId = parseObjectId(actor.userId, "userId");
    if (
      !schoolClass.classTeacherId ||
      !schoolClass.classTeacherId.equals(teacherObjectId)
    ) {
      throw new AppError(
        "Forbidden: you are not assigned as the class teacher for this class.",
        403
      );
    }
  }

  const students = await getStudentsCollection()
    .find({ classId: classObjectId, status: "active" })
    .sort({ rollNumber: 1 })
    .toArray();

  return students.map(toStudentResponse);
}

export async function updateStudent(
  id: string,
  input: UpdateStudentInput
): Promise<StudentResponse> {
  await ensureIndexes();

  const studentObjectId = parseObjectId(id, "student id");
  const collection = getStudentsCollection();
  const existing = await collection.findOne({ _id: studentObjectId });

  if (!existing) {
    throw new AppError("Student not found.", 404);
  }

  let targetClassObjectId = existing.classId;
  if (input.classId !== undefined) {
    targetClassObjectId = await validateActiveClass(input.classId);
  }

  const targetRollNumber = input.rollNumber ?? existing.rollNumber;
  const targetStatus = input.status ?? existing.status;

  if (
    targetStatus === "active" &&
    (input.classId !== undefined ||
      input.rollNumber !== undefined ||
      input.status === "active")
  ) {
    await ensureUniqueRollNumber(
      targetClassObjectId,
      targetRollNumber,
      studentObjectId
    );
  }

  const updateFields: Partial<StudentProfile> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) {
    updateFields.name = input.name;
  }

  if (input.dateOfBirth !== undefined) {
    updateFields.dateOfBirth = input.dateOfBirth;
  }

  if (input.gender !== undefined) {
    updateFields.gender = input.gender;
  }

  if (input.classId !== undefined) {
    updateFields.classId = targetClassObjectId;
  }

  if (input.rollNumber !== undefined) {
    updateFields.rollNumber = input.rollNumber;
  }

  if (input.address !== undefined) {
    updateFields.address = input.address;
  }

  if (input.admissionDate !== undefined) {
    updateFields.admissionDate = input.admissionDate;
  }

  if (input.status !== undefined) {
    updateFields.status = input.status;
  }

  const updated = await collection.findOneAndUpdate(
    { _id: studentObjectId },
    { $set: updateFields },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError("Student not found.", 404);
  }

  return toStudentResponse(updated);
}

export async function deactivateStudent(id: string): Promise<StudentResponse> {
  await ensureIndexes();

  const studentObjectId = parseObjectId(id, "student id");
  const collection = getStudentsCollection();
  const existing = await collection.findOne({ _id: studentObjectId });

  if (!existing) {
    throw new AppError("Student not found.", 404);
  }

  const now = new Date();
  const updated = await collection.findOneAndUpdate(
    { _id: studentObjectId },
    { $set: { status: "inactive", updatedAt: now } },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError("Student not found.", 404);
  }

  await getUsersCollection().updateOne(
    { _id: existing.userId },
    { $set: { status: "inactive", updatedAt: now } }
  );

  return toStudentResponse(updated);
}
