import { Collection, ObjectId, WithId } from "mongodb";
import { getDB } from "../config/db";
import { USER_ROLES, UserRole } from "../constants/roles";
import { SchoolClass } from "../types/class.types";
import {
  CreateDailyDiaryInput,
  DailyDiary,
  DailyDiaryFilters,
  DailyDiaryResponse,
  UpdateDailyDiaryInput,
} from "../types/daily-diary.types";
import { User } from "../types/user.types";
import { AppError, parseObjectId } from "../utils/app-error";
import { getClassesCollection } from "./class.service";
import {
  getStudentsByParentId,
  isParentLinkedToStudent,
} from "./parent-student.service";
import { getStudentsCollection } from "./student.service";
import { getUsersCollection } from "./user.service";

const DAILY_DIARIES_COLLECTION = "daily_diaries";

let indexesEnsured = false;

export interface DiaryActor {
  userId: string;
  role: UserRole;
}

export function getDailyDiariesCollection(): Collection<DailyDiary> {
  return getDB().collection<DailyDiary>(DAILY_DIARIES_COLLECTION);
}

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const collection = getDailyDiariesCollection();
  await collection.createIndex(
    { classId: 1, diaryDate: -1, status: 1 },
    { name: "idx_diary_class_date_status" }
  );
  await collection.createIndex(
    { createdBy: 1, diaryDate: -1, status: 1 },
    { name: "idx_diary_teacher_date_status" }
  );
  await collection.createIndex(
    { diaryDate: -1, status: 1 },
    { name: "idx_diary_date_status" }
  );
  indexesEnsured = true;
}

export function isValidDiaryDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

async function verifyActiveClass(classId: string): Promise<WithId<SchoolClass>> {
  const classObjectId = parseObjectId(classId, "classId");
  const schoolClass = await getClassesCollection().findOne({
    _id: classObjectId,
  });

  if (!schoolClass) {
    throw new AppError("Class not found.", 404);
  }

  if (schoolClass.status !== "active") {
    throw new AppError("Selected class is inactive.", 400);
  }

  return schoolClass;
}

async function hydrateDiaryEntries(
  docs: WithId<DailyDiary>[]
): Promise<DailyDiaryResponse[]> {
  if (docs.length === 0) {
    return [];
  }

  const classIds = Array.from(
    new Set(docs.map((d) => d.classId.toHexString()))
  ).map((id) => new ObjectId(id));

  const teacherIds = Array.from(
    new Set(docs.map((d) => d.createdBy.toHexString()))
  ).map((id) => new ObjectId(id));

  const [classes, teachers] = await Promise.all([
    getClassesCollection()
      .find({ _id: { $in: classIds } })
      .toArray(),
    getUsersCollection()
      .find(
        { _id: { $in: teacherIds } },
        { projection: { name: 1 } }
      )
      .toArray(),
  ]);

  const classMap = new Map<string, WithId<SchoolClass>>();
  for (const cls of classes) {
    classMap.set(cls._id.toHexString(), cls);
  }

  const teacherMap = new Map<string, WithId<User>>();
  for (const teacher of teachers) {
    teacherMap.set(teacher._id.toHexString(), teacher);
  }

  return docs.map((doc) => {
    const cls = classMap.get(doc.classId.toHexString());
    const teacher = teacherMap.get(doc.createdBy.toHexString());

    return {
      id: doc._id.toHexString(),
      classId: doc.classId.toHexString(),
      className: cls?.name ?? "Unknown Class",
      classSection: cls?.section ?? "-",
      academicYear: cls?.academicYear ?? "-",
      diaryDate: doc.diaryDate,
      title: doc.title,
      description: doc.description,
      createdBy: doc.createdBy.toHexString(),
      teacherName: teacher?.name ?? "Unknown Teacher",
      status: doc.status,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  });
}

export async function createDailyDiary(
  actor: DiaryActor,
  input: CreateDailyDiaryInput
): Promise<DailyDiaryResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  if (!isValidDiaryDate(input.diaryDate)) {
    throw new AppError("diaryDate must be a valid YYYY-MM-DD date.", 400);
  }

  const schoolClass = await verifyActiveClass(input.classId);
  const actorObjectId = parseObjectId(actor.userId, "userId");

  if (actor.role === USER_ROLES.TEACHER) {
    if (
      !schoolClass.classTeacherId ||
      !schoolClass.classTeacherId.equals(actorObjectId)
    ) {
      throw new AppError(
        "Forbidden: you are not assigned as the class teacher for this class.",
        403
      );
    }
  }

  const now = new Date();
  const doc: DailyDiary = {
    classId: schoolClass._id,
    diaryDate: input.diaryDate,
    title: input.title,
    description: input.description,
    createdBy: actorObjectId,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };

  const result = await getDailyDiariesCollection().insertOne(doc);
  const hydrated = await hydrateDiaryEntries([{ _id: result.insertedId, ...doc }]);
  return hydrated[0];
}

async function resolveAuthorizedClassIdsForRole(
  actor: DiaryActor,
  filters: DailyDiaryFilters
): Promise<ObjectId[] | null> {
  if (actor.role === USER_ROLES.ADMIN) {
    if (filters.classId) {
      return [parseObjectId(filters.classId, "classId")];
    }
    return null;
  }

  if (actor.role === USER_ROLES.TEACHER) {
    const teacherObjectId = parseObjectId(actor.userId, "userId");
    const assignedClasses = await getClassesCollection()
      .find(
        { classTeacherId: teacherObjectId, status: "active" },
        { projection: { _id: 1 } }
      )
      .toArray();

    const assignedIds = assignedClasses.map((c) => c._id);

    if (filters.classId) {
      const requestedId = parseObjectId(filters.classId, "classId");
      const isAuthorized = assignedIds.some((id) => id.equals(requestedId));
      if (!isAuthorized) {
        throw new AppError(
          "Forbidden: you are not authorized to view diaries for this class.",
          403
        );
      }
      return [requestedId];
    }

    return assignedIds;
  }

  if (actor.role === USER_ROLES.STUDENT) {
    const studentUserId = parseObjectId(actor.userId, "userId");
    const [studentUser, studentProfile] = await Promise.all([
      getUsersCollection().findOne(
        { _id: studentUserId },
        { projection: { status: 1 } }
      ),
      getStudentsCollection().findOne(
        { userId: studentUserId, status: "active" },
        { projection: { classId: 1 } }
      ),
    ]);

    if (!studentUser || studentUser.status !== "active" || !studentProfile) {
      throw new AppError(
        "Forbidden: your student account is pending admin approval or inactive.",
        403
      );
    }

    if (!studentProfile.classId) {
      return [];
    }

    if (filters.classId) {
      const requestedId = parseObjectId(filters.classId, "classId");
      if (!studentProfile.classId.equals(requestedId)) {
        throw new AppError(
          "Forbidden: students can only view diaries for their own class.",
          403
        );
      }
    }

    return [studentProfile.classId];
  }

  if (actor.role === USER_ROLES.PARENT) {
    let targetStudentUserIds: ObjectId[] = [];

    if (filters.studentId) {
      const linked = await isParentLinkedToStudent(
        actor.userId,
        filters.studentId
      );
      if (!linked) {
        throw new AppError(
          "Forbidden: you can only view diaries for your linked children.",
          403
        );
      }
      targetStudentUserIds = [parseObjectId(filters.studentId, "studentId")];
    } else {
      const children = await getStudentsByParentId(actor.userId);
      targetStudentUserIds = children.map(
        (child) => new ObjectId(child.student.id)
      );
    }

    if (targetStudentUserIds.length === 0) {
      return [];
    }

    const childProfiles = await getStudentsCollection()
      .find(
        { userId: { $in: targetStudentUserIds }, status: "active" },
        { projection: { classId: 1 } }
      )
      .toArray();

    return childProfiles
      .map((p) => p.classId)
      .filter((id): id is ObjectId => Boolean(id));
  }

  throw new AppError("Forbidden: insufficient permissions.", 403);
}

export async function listDailyDiaries(
  actor: DiaryActor,
  filters: DailyDiaryFilters
): Promise<DailyDiaryResponse[]> {
  await ensureIndexes();

  if (filters.date && !isValidDiaryDate(filters.date)) {
    throw new AppError("date filter must be a valid YYYY-MM-DD date.", 400);
  }

  const authorizedClassIds = await resolveAuthorizedClassIdsForRole(
    actor,
    filters
  );

  if (authorizedClassIds !== null && authorizedClassIds.length === 0) {
    return [];
  }

  const query: {
    status: "active";
    classId?: { $in: ObjectId[] };
    diaryDate?: string;
    createdBy?: ObjectId;
  } = {
    status: "active",
  };

  if (authorizedClassIds !== null) {
    query.classId = { $in: authorizedClassIds };
  }

  if (filters.date) {
    query.diaryDate = filters.date;
  }

  if (filters.teacherId && actor.role === USER_ROLES.ADMIN) {
    query.createdBy = parseObjectId(filters.teacherId, "teacherId");
  }

  const docs = await getDailyDiariesCollection()
    .find(query)
    .sort({ diaryDate: -1, createdAt: -1 })
    .toArray();

  return hydrateDiaryEntries(docs);
}

export async function getDailyDiaryById(
  actor: DiaryActor,
  diaryId: string
): Promise<DailyDiaryResponse> {
  await ensureIndexes();

  const diaryObjectId = parseObjectId(diaryId, "diary id");
  const entry = await getDailyDiariesCollection().findOne({
    _id: diaryObjectId,
    status: "active",
  });

  if (!entry) {
    throw new AppError("Diary entry not found.", 404);
  }

  if (actor.role !== USER_ROLES.ADMIN) {
    const allowedClassIds = await resolveAuthorizedClassIdsForRole(actor, {});
    const isAllowed =
      allowedClassIds !== null &&
      allowedClassIds.some((id) => id.equals(entry.classId));

    if (!isAllowed) {
      throw new AppError(
        "Forbidden: you do not have permission to view this diary entry.",
        403
      );
    }
  }

  const hydrated = await hydrateDiaryEntries([entry]);
  return hydrated[0];
}

export async function updateDailyDiary(
  actor: DiaryActor,
  diaryId: string,
  input: UpdateDailyDiaryInput
): Promise<DailyDiaryResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  const diaryObjectId = parseObjectId(diaryId, "diary id");
  const collection = getDailyDiariesCollection();
  const existing = await collection.findOne({
    _id: diaryObjectId,
    status: "active",
  });

  if (!existing) {
    throw new AppError("Diary entry not found.", 404);
  }

  const actorObjectId = parseObjectId(actor.userId, "userId");
  if (
    actor.role === USER_ROLES.TEACHER &&
    !existing.createdBy.equals(actorObjectId)
  ) {
    throw new AppError(
      "Forbidden: you can only edit your own diary entries.",
      403
    );
  }

  if (input.diaryDate !== undefined && !isValidDiaryDate(input.diaryDate)) {
    throw new AppError("diaryDate must be a valid YYYY-MM-DD date.", 400);
  }

  let targetClassId = existing.classId;
  if (input.classId !== undefined) {
    const targetClass = await verifyActiveClass(input.classId);
    if (
      actor.role === USER_ROLES.TEACHER &&
      (!targetClass.classTeacherId ||
        !targetClass.classTeacherId.equals(actorObjectId))
    ) {
      throw new AppError(
        "Forbidden: you are not assigned as the class teacher for the target class.",
        403
      );
    }
    targetClassId = targetClass._id;
  }

  const updateFields: Partial<DailyDiary> = {
    updatedAt: new Date(),
  };

  if (input.classId !== undefined) {
    updateFields.classId = targetClassId;
  }
  if (input.diaryDate !== undefined) {
    updateFields.diaryDate = input.diaryDate;
  }
  if (input.title !== undefined) {
    updateFields.title = input.title;
  }
  if (input.description !== undefined) {
    updateFields.description = input.description;
  }

  const updated = await collection.findOneAndUpdate(
    { _id: diaryObjectId, status: "active" },
    { $set: updateFields },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError("Diary entry not found.", 404);
  }

  const hydrated = await hydrateDiaryEntries([updated]);
  return hydrated[0];
}

export async function deleteDailyDiary(
  actor: DiaryActor,
  diaryId: string
): Promise<void> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  const diaryObjectId = parseObjectId(diaryId, "diary id");
  const collection = getDailyDiariesCollection();
  const existing = await collection.findOne({
    _id: diaryObjectId,
    status: "active",
  });

  if (!existing) {
    throw new AppError("Diary entry not found.", 404);
  }

  const actorObjectId = parseObjectId(actor.userId, "userId");
  if (
    actor.role === USER_ROLES.TEACHER &&
    !existing.createdBy.equals(actorObjectId)
  ) {
    throw new AppError(
      "Forbidden: you can only delete your own diary entries.",
      403
    );
  }

  await collection.updateOne(
    { _id: diaryObjectId },
    { $set: { status: "deleted", updatedAt: new Date() } }
  );
}
