import { Collection, MongoServerError, ObjectId, WithId } from "mongodb";
import { getDB } from "../config/db";
import { USER_ROLES } from "../constants/roles";
import {
  CLASS_STATUSES,
  ClassResponse,
  ClassStatus,
  CreateClassInput,
  SchoolClass,
  UpdateClassInput,
} from "../types/class.types";
import { AppError, parseObjectId } from "../utils/app-error";
import { getUsersCollection } from "./user.service";

const CLASSES_COLLECTION = "classes";
const STUDENTS_COLLECTION = "students";

let indexesEnsured = false;

export function getClassesCollection(): Collection<SchoolClass> {
  return getDB().collection<SchoolClass>(CLASSES_COLLECTION);
}

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const collection = getClassesCollection();
  await collection.createIndex(
    { name: 1, section: 1, academicYear: 1 },
    { unique: true, name: "unique_class_section_year" }
  );
  await collection.createIndex({ status: 1 }, { name: "idx_class_status" });
  indexesEnsured = true;
}

export function isValidClassStatus(value: unknown): value is ClassStatus {
  return (
    typeof value === "string" &&
    CLASS_STATUSES.some((status) => status === value)
  );
}

function toClassResponse(doc: WithId<SchoolClass>): ClassResponse {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    section: doc.section,
    academicYear: doc.academicYear,
    classTeacherId: doc.classTeacherId?.toHexString(),
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function validateTeacherId(teacherId: string): Promise<ObjectId> {
  const teacherObjectId = parseObjectId(teacherId, "classTeacherId");
  const teacher = await getUsersCollection().findOne(
    { _id: teacherObjectId },
    { projection: { role: 1 } }
  );

  if (!teacher) {
    throw new AppError("Assigned class teacher not found.", 404);
  }

  if (teacher.role !== USER_ROLES.TEACHER) {
    throw new AppError(
      "Assigned classTeacherId must belong to a user with the teacher role.",
      400
    );
  }

  return teacherObjectId;
}

export async function createClass(
  input: CreateClassInput
): Promise<ClassResponse> {
  await ensureIndexes();

  let classTeacherObjectId: ObjectId | undefined;
  if (input.classTeacherId) {
    classTeacherObjectId = await validateTeacherId(input.classTeacherId);
  }

  const collection = getClassesCollection();
  const existing = await collection.findOne({
    name: input.name,
    section: input.section,
    academicYear: input.academicYear,
  });

  if (existing) {
    throw new AppError(
      "A class with this name, section, and academicYear already exists.",
      409
    );
  }

  const now = new Date();
  const doc: SchoolClass = {
    name: input.name,
    section: input.section,
    academicYear: input.academicYear,
    classTeacherId: classTeacherObjectId,
    status: input.status ?? "active",
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await collection.insertOne(doc);
    return toClassResponse({ _id: result.insertedId, ...doc });
  } catch (error: unknown) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new AppError(
        "A class with this name, section, and academicYear already exists.",
        409
      );
    }
    throw error;
  }
}

export async function getAllClasses(): Promise<ClassResponse[]> {
  await ensureIndexes();

  const classes = await getClassesCollection()
    .find()
    .sort({ academicYear: -1, name: 1, section: 1 })
    .toArray();

  return classes.map(toClassResponse);
}

export async function getClassesByTeacherId(
  teacherId: string
): Promise<ClassResponse[]> {
  await ensureIndexes();

  const teacherObjectId = parseObjectId(teacherId, "teacherId");
  const classes = await getClassesCollection()
    .find({ classTeacherId: teacherObjectId, status: "active" })
    .sort({ academicYear: -1, name: 1, section: 1 })
    .toArray();

  return classes.map(toClassResponse);
}

export async function getClassById(id: string): Promise<ClassResponse> {
  await ensureIndexes();

  const classObjectId = parseObjectId(id, "class id");
  const found = await getClassesCollection().findOne({ _id: classObjectId });

  if (!found) {
    throw new AppError("Class not found.", 404);
  }

  return toClassResponse(found);
}

export async function updateClass(
  id: string,
  input: UpdateClassInput
): Promise<ClassResponse> {
  await ensureIndexes();

  const classObjectId = parseObjectId(id, "class id");
  const collection = getClassesCollection();
  const existing = await collection.findOne({ _id: classObjectId });

  if (!existing) {
    throw new AppError("Class not found.", 404);
  }

  const updateFields: Partial<SchoolClass> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) {
    updateFields.name = input.name;
  }

  if (input.section !== undefined) {
    updateFields.section = input.section;
  }

  if (input.academicYear !== undefined) {
    updateFields.academicYear = input.academicYear;
  }

  if (input.status !== undefined) {
    updateFields.status = input.status;
  }

  const unsetFields: { classTeacherId?: "" } = {};
  if (input.classTeacherId === null) {
    unsetFields.classTeacherId = "";
  } else if (input.classTeacherId !== undefined) {
    updateFields.classTeacherId = await validateTeacherId(input.classTeacherId);
  }

  try {
    const updateOperation: {
      $set: Partial<SchoolClass>;
      $unset?: { classTeacherId?: "" };
    } = { $set: updateFields };

    if (Object.keys(unsetFields).length > 0) {
      updateOperation.$unset = unsetFields;
    }

    const updated = await collection.findOneAndUpdate(
      { _id: classObjectId },
      updateOperation,
      { returnDocument: "after" }
    );

    if (!updated) {
      throw new AppError("Class not found.", 404);
    }

    return toClassResponse(updated);
  } catch (error: unknown) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new AppError(
        "A class with this name, section, and academicYear already exists.",
        409
      );
    }
    throw error;
  }
}

export async function deleteClass(id: string): Promise<void> {
  await ensureIndexes();

  const classObjectId = parseObjectId(id, "class id");
  const collection = getClassesCollection();
  const existing = await collection.findOne(
    { _id: classObjectId },
    { projection: { _id: 1 } }
  );

  if (!existing) {
    throw new AppError("Class not found.", 404);
  }

  const assignedStudent = await getDB()
    .collection(STUDENTS_COLLECTION)
    .findOne({ classId: classObjectId }, { projection: { _id: 1 } });

  if (assignedStudent) {
    throw new AppError(
      "Cannot delete class because students are assigned to it.",
      409
    );
  }

  await collection.deleteOne({ _id: classObjectId });
}
