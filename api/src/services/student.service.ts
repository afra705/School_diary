import { Collection, MongoServerError, ObjectId, WithId } from "mongodb";
import { getAuth } from "../config/auth";
import { getDB } from "../config/db";
import { USER_ROLES } from "../constants/roles";
import { SchoolClass } from "../types/class.types";
import {
  AssignStudentAcademicInput,
  CreateStudentInput,
  PaginatedPendingStudentsResult,
  PaginatedStudentsResult,
  PendingStudentItem,
  STUDENT_GENDERS,
  STUDENT_STATUSES,
  StudentGender,
  StudentMeResponse,
  StudentProfile,
  StudentResponse,
  StudentStatus,
  UpdateStudentInput,
} from "../types/student.types";
import { User } from "../types/user.types";
import { AppError, parseObjectId } from "../utils/app-error";
import { getClassesCollection } from "./class.service";
import { linkParentToStudent, ParentStudentError } from "./parent-student.service";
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
  const existingIndexes = await collection.indexes();
  const oldAdmissionIdx = existingIndexes.find(
    (idx) => idx.name === "unique_student_admission_id" && !idx.sparse
  );
  if (oldAdmissionIdx) {
    await collection.dropIndex("unique_student_admission_id");
  }

  await collection.createIndex(
    { studentId: 1 },
    { unique: true, sparse: true, name: "unique_student_admission_id" }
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
    studentId: doc.studentId ?? "",
    name: doc.name,
    dateOfBirth: doc.dateOfBirth,
    gender: doc.gender,
    classId: doc.classId ? doc.classId.toHexString() : "",
    rollNumber: doc.rollNumber ?? 0,
    address: doc.address,
    admissionDate: doc.admissionDate,
    status: doc.status,
    approvedBy: doc.approvedBy?.toHexString(),
    approvedAt: doc.approvedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function validateActiveClass(
  classId: string
): Promise<WithId<SchoolClass>> {
  const classObjectId = parseObjectId(classId, "classId");
  const schoolClass = await getClassesCollection().findOne({
    _id: classObjectId,
  });

  if (!schoolClass) {
    throw new AppError("Assigned class not found.", 404);
  }

  if (schoolClass.status !== "active") {
    throw new AppError("Cannot assign student to an inactive class.", 400);
  }

  return schoolClass;
}

async function ensureUniqueRollNumber(
  classObjectId: ObjectId,
  rollNumber: number,
  excludeStudentObjectId?: ObjectId
): Promise<void> {
  const query: {
    classId: ObjectId;
    rollNumber: number;
    status: { $in: StudentStatus[] };
    _id?: { $ne: ObjectId };
  } = {
    classId: classObjectId,
    rollNumber,
    status: { $in: ["active", "pending"] },
  };

  if (excludeStudentObjectId) {
    query._id = { $ne: excludeStudentObjectId };
  }

  const duplicateRoll = await getStudentsCollection().findOne(query, {
    projection: { _id: 1 },
  });

  if (duplicateRoll) {
    throw new AppError(
      "Roll number already exists in this class, section, and academic year.",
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

async function resolveStudentUserAndProfile(targetId: string): Promise<{
  user: WithId<User>;
  profile: WithId<StudentProfile> | null;
}> {
  const objectId = parseObjectId(targetId, "student id");

  const directUser = await getUsersCollection().findOne({
    _id: objectId,
    role: USER_ROLES.STUDENT,
  });

  if (directUser) {
    const profile = await getStudentsCollection().findOne({
      userId: directUser._id,
    });
    return { user: directUser, profile };
  }

  const directProfile = await getStudentsCollection().findOne({
    _id: objectId,
  });

  if (directProfile) {
    const user = await getUsersCollection().findOne({
      _id: directProfile.userId,
      role: USER_ROLES.STUDENT,
    });
    if (user) {
      return { user, profile: directProfile };
    }
  }

  throw new AppError("Student not found.", 404);
}

export async function createStudent(
  input: CreateStudentInput
): Promise<StudentResponse> {
  await ensureIndexes();

  const schoolClass = await validateActiveClass(input.classId);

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

  await ensureUniqueRollNumber(schoolClass._id, input.rollNumber);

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
    classId: schoolClass._id,
    rollNumber: input.rollNumber,
    address: input.address,
    admissionDate: input.admissionDate,
    status: "active",
    approvedAt: now,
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

export async function getPendingStudents(
  page: number,
  limit: number,
  search?: string
): Promise<PaginatedPendingStudentsResult> {
  await ensureIndexes();

  const safePage = page > 0 ? page : 1;
  const safeLimit = limit > 0 ? Math.min(limit, 100) : 10;
  const skip = (safePage - 1) * safeLimit;

  const query: {
    role: typeof USER_ROLES.STUDENT;
    status: "pending";
    $or?: Array<{ name: RegExp } | { email: RegExp }>;
  } = {
    role: USER_ROLES.STUDENT,
    status: "pending",
  };

  if (search && search.trim() !== "") {
    const regex = new RegExp(
      search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    query.$or = [{ name: regex }, { email: regex }];
  }

  const usersCollection = getUsersCollection();
  const [pendingUsers, total] = await Promise.all([
    usersCollection
      .find(query, {
        projection: { name: 1, email: 1, status: 1, createdAt: 1 },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .toArray(),
    usersCollection.countDocuments(query),
  ]);

  if (pendingUsers.length === 0) {
    return {
      items: [],
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    };
  }

  const userIds = pendingUsers.map((u) => u._id);
  const profiles = await getStudentsCollection()
    .find({ userId: { $in: userIds } })
    .toArray();

  const profileMap = new Map<string, WithId<StudentProfile>>();
  const classIds: ObjectId[] = [];
  for (const p of profiles) {
    profileMap.set(p.userId.toHexString(), p);
    if (p.classId) {
      classIds.push(p.classId);
    }
  }

  const classes =
    classIds.length > 0
      ? await getClassesCollection()
          .find({ _id: { $in: classIds } })
          .toArray()
      : [];
  const classMap = new Map<string, WithId<SchoolClass>>();
  for (const cls of classes) {
    classMap.set(cls._id.toHexString(), cls);
  }

  const items: PendingStudentItem[] = pendingUsers.map((u) => {
    const prof = profileMap.get(u._id.toHexString());
    const cls = prof?.classId
      ? classMap.get(prof.classId.toHexString())
      : undefined;

    return {
      id: prof ? prof._id.toHexString() : u._id.toHexString(),
      userId: u._id.toHexString(),
      name: u.name,
      email: u.email,
      status: "pending",
      registeredAt: u.createdAt,
      hasAssignment: Boolean(prof?.studentId && prof?.classId && prof?.rollNumber),
      studentId: prof?.studentId,
      classId: prof?.classId?.toHexString(),
      className: cls?.name,
      classSection: cls?.section,
      academicYear: cls?.academicYear,
      rollNumber: prof?.rollNumber,
    };
  });

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function assignStudentAcademicInfo(
  adminUserId: string,
  targetId: string,
  input: AssignStudentAcademicInput
): Promise<PendingStudentItem> {
  await ensureIndexes();

  const adminObjectId = parseObjectId(adminUserId, "adminUserId");
  const { user, profile } = await resolveStudentUserAndProfile(targetId);

  const schoolClass = await validateActiveClass(input.classId);
  const studentsCollection = getStudentsCollection();

  const duplicateAdmission = await studentsCollection.findOne({
    studentId: input.studentId,
    ...(profile ? { _id: { $ne: profile._id } } : {}),
  });

  if (duplicateAdmission) {
    throw new AppError(
      "A student with this Student ID already exists.",
      409
    );
  }

  await ensureUniqueRollNumber(
    schoolClass._id,
    input.rollNumber,
    profile?._id
  );

  if (input.parentId) {
    try {
      await linkParentToStudent({
        parentId: input.parentId,
        studentId: user._id.toHexString(),
        relation: input.relation ?? "Guardian",
      });
    } catch (error: unknown) {
      if (error instanceof ParentStudentError && error.statusCode === 409) {
        // Parent is already linked to this student — safe to proceed.
      } else {
        throw error;
      }
    }
  }

  const now = new Date();
  const historyEntry = {
    studentId: input.studentId,
    classId: schoolClass._id,
    rollNumber: input.rollNumber,
    academicYear: schoolClass.academicYear,
    assignedBy: adminObjectId,
    assignedAt: now,
  };

  let savedProfile: WithId<StudentProfile>;
  if (profile) {
    const updated = await studentsCollection.findOneAndUpdate(
      { _id: profile._id },
      {
        $set: {
          studentId: input.studentId,
          classId: schoolClass._id,
          rollNumber: input.rollNumber,
          updatedAt: now,
        },
        $push: { assignmentHistory: historyEntry },
      },
      { returnDocument: "after" }
    );
    if (!updated) {
      throw new AppError("Failed to update student assignment.", 500);
    }
    savedProfile = updated;
  } else {
    const newDoc: StudentProfile = {
      userId: user._id,
      studentId: input.studentId,
      name: user.name,
      classId: schoolClass._id,
      rollNumber: input.rollNumber,
      admissionDate: now,
      status: user.status === "active" ? "active" : "pending",
      assignmentHistory: [historyEntry],
      createdAt: now,
      updatedAt: now,
    };
    const res = await studentsCollection.insertOne(newDoc);
    savedProfile = { _id: res.insertedId, ...newDoc };
  }

  return {
    id: savedProfile._id.toHexString(),
    userId: user._id.toHexString(),
    name: user.name,
    email: user.email,
    status: savedProfile.status,
    registeredAt: user.createdAt,
    hasAssignment: true,
    studentId: savedProfile.studentId,
    classId: schoolClass._id.toHexString(),
    className: schoolClass.name,
    classSection: schoolClass.section,
    academicYear: schoolClass.academicYear,
    rollNumber: savedProfile.rollNumber,
  };
}

export async function approveStudentAccount(
  adminUserId: string,
  targetId: string
): Promise<StudentResponse> {
  await ensureIndexes();

  const adminObjectId = parseObjectId(adminUserId, "adminUserId");
  const { user, profile } = await resolveStudentUserAndProfile(targetId);

  if (user.status === "active" && profile?.status === "active") {
    throw new AppError("Student account is already active.", 409);
  }

  if (
    !profile ||
    !profile.studentId ||
    !profile.classId ||
    !profile.rollNumber
  ) {
    throw new AppError(
      "Academic assignment (Student ID, Class, and Roll Number) must be completed before approval.",
      400
    );
  }

  const schoolClass = await validateActiveClass(profile.classId.toHexString());
  await ensureUniqueRollNumber(
    schoolClass._id,
    profile.rollNumber,
    profile._id
  );

  const now = new Date();
  const [updatedProfile] = await Promise.all([
    getStudentsCollection().findOneAndUpdate(
      { _id: profile._id },
      {
        $set: {
          status: "active",
          approvedBy: adminObjectId,
          approvedAt: now,
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    ),
    getUsersCollection().updateOne(
      { _id: user._id },
      { $set: { status: "active", updatedAt: now } }
    ),
  ]);

  if (!updatedProfile) {
    throw new AppError("Failed to approve student.", 500);
  }

  return toStudentResponse(updatedProfile);
}

export async function updateStudentAccountStatus(
  targetId: string,
  status: StudentStatus
): Promise<{ userId: string; status: StudentStatus }> {
  await ensureIndexes();

  const { user, profile } = await resolveStudentUserAndProfile(targetId);
  const now = new Date();

  await getUsersCollection().updateOne(
    { _id: user._id },
    { $set: { status, updatedAt: now } }
  );

  if (profile) {
    await getStudentsCollection().updateOne(
      { _id: profile._id },
      { $set: { status, updatedAt: now } }
    );
  }

  return { userId: user._id.toHexString(), status };
}

export async function getStudentMe(userId: string): Promise<StudentMeResponse> {
  await ensureIndexes();

  const userObjectId = parseObjectId(userId, "userId");
  const user = await getUsersCollection().findOne({
    _id: userObjectId,
    role: USER_ROLES.STUDENT,
  });

  if (!user) {
    throw new AppError("Student user not found.", 404);
  }

  const profile = await getStudentsCollection().findOne({
    userId: user._id,
  });

  let cls: WithId<SchoolClass> | null = null;
  if (profile?.classId) {
    cls = await getClassesCollection().findOne({ _id: profile.classId });
  }

  return {
    userId: user._id.toHexString(),
    name: user.name,
    email: user.email,
    accountStatus: user.status ?? "pending",
    profileId: profile?._id.toHexString(),
    studentId: profile?.studentId,
    classId: profile?.classId?.toHexString(),
    className: cls?.name,
    classSection: cls?.section,
    academicYear: cls?.academicYear,
    rollNumber: profile?.rollNumber,
    approvedAt: profile?.approvedAt,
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
    const targetClass = await validateActiveClass(input.classId);
    targetClassObjectId = targetClass._id;
  }

  const targetRollNumber = input.rollNumber ?? existing.rollNumber;
  const targetStatus = input.status ?? existing.status;

  if (
    targetStatus === "active" &&
    targetClassObjectId &&
    targetRollNumber !== undefined &&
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

  if (input.status !== undefined) {
    await getUsersCollection().updateOne(
      { _id: existing.userId },
      { $set: { status: input.status, updatedAt: new Date() } }
    );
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
