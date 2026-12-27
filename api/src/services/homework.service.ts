import { Collection, ObjectId, WithId } from "mongodb";
import { getDB } from "../config/db";
import { USER_ROLES, UserRole } from "../constants/roles";
import { SchoolClass } from "../types/class.types";
import {
  CreateHomeworkInput,
  HOMEWORK_STATUSES,
  Homework,
  HomeworkFilters,
  HomeworkResponse,
  HomeworkStatus,
  PaginatedHomeworkResult,
  UpdateHomeworkInput,
} from "../types/homework.types";
import { User } from "../types/user.types";
import { AppError, parseObjectId } from "../utils/app-error";
import { getClassesCollection } from "./class.service";
import { isValidDiaryDate } from "./daily-diary.service";
import {
  getStudentsByParentId,
  isParentLinkedToStudent,
} from "./parent-student.service";
import { getStudentsCollection } from "./student.service";
import { getUsersCollection } from "./user.service";

const HOMEWORKS_COLLECTION = "homeworks";

let indexesEnsured = false;

export interface HomeworkActor {
  userId: string;
  role: UserRole;
}

export function getHomeworksCollection(): Collection<Homework> {
  return getDB().collection<Homework>(HOMEWORKS_COLLECTION);
}

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const collection = getHomeworksCollection();
  await collection.createIndex(
    { classId: 1, status: 1, dueDate: 1 },
    { name: "idx_homework_class_status_due" }
  );
  await collection.createIndex(
    { teacherId: 1, status: 1, dueDate: -1 },
    { name: "idx_homework_teacher_status_due" }
  );
  await collection.createIndex(
    { subject: 1, status: 1 },
    { name: "idx_homework_subject_status" }
  );
  await collection.createIndex(
    { dueDate: 1, status: 1 },
    { name: "idx_homework_due_status" }
  );
  indexesEnsured = true;
}

export function isValidHomeworkStatus(value: unknown): value is HomeworkStatus {
  return (
    typeof value === "string" &&
    HOMEWORK_STATUSES.some((status) => status === value)
  );
}

function validateHomeworkDates(assignedDate: string, dueDate: string): void {
  if (!isValidDiaryDate(assignedDate) || !isValidDiaryDate(dueDate)) {
    throw new AppError(
      "assignedDate and dueDate must be valid YYYY-MM-DD dates.",
      400
    );
  }

  if (dueDate < assignedDate) {
    throw new AppError("dueDate cannot be before assignedDate.", 400);
  }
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

async function hydrateHomeworks(
  docs: WithId<Homework>[]
): Promise<HomeworkResponse[]> {
  if (docs.length === 0) {
    return [];
  }

  const classIds = Array.from(
    new Set(docs.map((d) => d.classId.toHexString()))
  ).map((id) => new ObjectId(id));

  const teacherIds = Array.from(
    new Set(docs.map((d) => d.teacherId.toHexString()))
  ).map((id) => new ObjectId(id));

  const [classes, teachers] = await Promise.all([
    getClassesCollection()
      .find({ _id: { $in: classIds } })
      .toArray(),
    getUsersCollection()
      .find({ _id: { $in: teacherIds } }, { projection: { name: 1 } })
      .toArray(),
  ]);

  const classMap = new Map<string, WithId<SchoolClass>>();
  for (const cls of classes) {
    classMap.set(cls._id.toHexString(), cls);
  }

  const teacherMap = new Map<string, WithId<User>>();
  for (const t of teachers) {
    teacherMap.set(t._id.toHexString(), t);
  }

  return docs.map((doc) => {
    const cls = classMap.get(doc.classId.toHexString());
    const teacher = teacherMap.get(doc.teacherId.toHexString());

    return {
      id: doc._id.toHexString(),
      title: doc.title,
      description: doc.description,
      subject: doc.subject,
      classId: doc.classId.toHexString(),
      className: cls?.name ?? "Unknown Class",
      classSection: cls?.section ?? "-",
      academicYear: cls?.academicYear ?? "-",
      teacherId: doc.teacherId.toHexString(),
      teacherName: teacher?.name ?? "Unknown Teacher",
      assignedDate: doc.assignedDate,
      dueDate: doc.dueDate,
      attachments: doc.attachments,
      status: doc.status,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  });
}

export async function createHomework(
  actor: HomeworkActor,
  input: CreateHomeworkInput
): Promise<HomeworkResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError(
      "Forbidden: only admins and teachers can create homework.",
      403
    );
  }

  validateHomeworkDates(input.assignedDate, input.dueDate);

  const schoolClass = await verifyActiveClass(input.classId);
  const actorObjectId = parseObjectId(actor.userId, "userId");

  let teacherObjectId = actorObjectId;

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
  } else if (input.teacherId) {
    const requestedTeacherId = parseObjectId(input.teacherId, "teacherId");
    const teacherUser = await getUsersCollection().findOne(
      { _id: requestedTeacherId, role: USER_ROLES.TEACHER },
      { projection: { _id: 1 } }
    );
    if (!teacherUser) {
      throw new AppError("Assigned teacher user not found.", 404);
    }
    teacherObjectId = requestedTeacherId;
  }

  const now = new Date();
  const doc: Homework = {
    title: input.title,
    description: input.description,
    subject: input.subject,
    classId: schoolClass._id,
    teacherId: teacherObjectId,
    assignedDate: input.assignedDate,
    dueDate: input.dueDate,
    attachments:
      input.attachments && input.attachments.length > 0
        ? input.attachments
        : undefined,
    status: input.status ?? "published",
    createdAt: now,
    updatedAt: now,
  };

  const result = await getHomeworksCollection().insertOne(doc);
  const hydrated = await hydrateHomeworks([{ _id: result.insertedId, ...doc }]);
  return hydrated[0];
}

async function resolveHomeworkScope(
  actor: HomeworkActor,
  filters: HomeworkFilters
): Promise<{
  classIds: ObjectId[] | null;
  onlyPublished: boolean;
}> {
  if (actor.role === USER_ROLES.ADMIN) {
    return {
      classIds: filters.classId
        ? [parseObjectId(filters.classId, "classId")]
        : null,
      onlyPublished: false,
    };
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
      if (!assignedIds.some((id) => id.equals(requestedId))) {
        throw new AppError(
          "Forbidden: you are not authorized to view homework for this class.",
          403
        );
      }
      return { classIds: [requestedId], onlyPublished: false };
    }

    return { classIds: assignedIds, onlyPublished: false };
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
      return { classIds: [], onlyPublished: true };
    }

    if (filters.classId) {
      const requestedId = parseObjectId(filters.classId, "classId");
      if (!studentProfile.classId.equals(requestedId)) {
        throw new AppError(
          "Forbidden: students can only view homework for their own class.",
          403
        );
      }
    }

    if (filters.status && filters.status !== "published") {
      throw new AppError(
        "Forbidden: students can only view published homework.",
        403
      );
    }

    return { classIds: [studentProfile.classId], onlyPublished: true };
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
          "Forbidden: you can only view homework for your linked children.",
          403
        );
      }
      targetStudentUserIds = [parseObjectId(filters.studentId, "studentId")];
    } else {
      const children = await getStudentsByParentId(actor.userId);
      targetStudentUserIds = children.map((c) => new ObjectId(c.student.id));
    }

    if (targetStudentUserIds.length === 0) {
      return { classIds: [], onlyPublished: true };
    }

    if (filters.status && filters.status !== "published") {
      throw new AppError(
        "Forbidden: parents can only view published homework.",
        403
      );
    }

    const profiles = await getStudentsCollection()
      .find(
        { userId: { $in: targetStudentUserIds }, status: "active" },
        { projection: { classId: 1 } }
      )
      .toArray();

    const classIds = profiles
      .map((p) => p.classId)
      .filter((id): id is ObjectId => Boolean(id));

    return { classIds, onlyPublished: true };
  }

  throw new AppError("Forbidden: insufficient permissions.", 403);
}

export async function listHomeworks(
  actor: HomeworkActor,
  filters: HomeworkFilters
): Promise<PaginatedHomeworkResult> {
  await ensureIndexes();

  if (filters.date && !isValidDiaryDate(filters.date)) {
    throw new AppError("date must be a valid YYYY-MM-DD date.", 400);
  }

  const scope = await resolveHomeworkScope(actor, filters);
  if (scope.classIds !== null && scope.classIds.length === 0) {
    return {
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    };
  }

  const andConditions: Array<Record<string, unknown>> = [];

  if (scope.classIds !== null) {
    andConditions.push({ classId: { $in: scope.classIds } });
  }

  if (scope.onlyPublished) {
    andConditions.push({ status: "published" });
  } else if (filters.status) {
    andConditions.push({ status: filters.status });
  }

  if (filters.teacherId && actor.role === USER_ROLES.ADMIN) {
    andConditions.push({
      teacherId: parseObjectId(filters.teacherId, "teacherId"),
    });
  }

  if (filters.subject && filters.subject.trim() !== "") {
    const escaped = filters.subject
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    andConditions.push({ subject: new RegExp(escaped, "i") });
  }

  if (filters.date) {
    andConditions.push({
      $or: [{ dueDate: filters.date }, { assignedDate: filters.date }],
    });
  }

  if (filters.search && filters.search.trim() !== "") {
    const escaped = filters.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    andConditions.push({
      $or: [{ title: regex }, { description: regex }, { subject: regex }],
    });
  }

  const query = andConditions.length > 0 ? { $and: andConditions } : {};

  const page = filters.page && filters.page > 0 ? filters.page : 1;
  const limit =
    filters.limit && filters.limit > 0 ? Math.min(filters.limit, 100) : 20;
  const skip = (page - 1) * limit;

  const collection = getHomeworksCollection();
  const [docs, total] = await Promise.all([
    collection
      .find(query)
      .sort({ dueDate: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    items: await hydrateHomeworks(docs),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getHomeworkById(
  actor: HomeworkActor,
  id: string
): Promise<HomeworkResponse> {
  await ensureIndexes();

  const homeworkObjectId = parseObjectId(id, "homework id");
  const doc = await getHomeworksCollection().findOne({
    _id: homeworkObjectId,
  });

  if (!doc) {
    throw new AppError("Homework not found.", 404);
  }

  if (actor.role !== USER_ROLES.ADMIN) {
    const scope = await resolveHomeworkScope(actor, {});
    const classAllowed =
      scope.classIds === null ||
      scope.classIds.some((cid) => cid.equals(doc.classId));
    const statusAllowed = !scope.onlyPublished || doc.status === "published";

    if (!classAllowed || !statusAllowed) {
      throw new AppError(
        "Forbidden: you do not have permission to view this homework.",
        403
      );
    }
  }

  const hydrated = await hydrateHomeworks([doc]);
  return hydrated[0];
}

export async function updateHomework(
  actor: HomeworkActor,
  id: string,
  input: UpdateHomeworkInput
): Promise<HomeworkResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  const homeworkObjectId = parseObjectId(id, "homework id");
  const collection = getHomeworksCollection();
  const existing = await collection.findOne({ _id: homeworkObjectId });

  if (!existing) {
    throw new AppError("Homework not found.", 404);
  }

  const actorObjectId = parseObjectId(actor.userId, "userId");
  if (
    actor.role === USER_ROLES.TEACHER &&
    !existing.teacherId.equals(actorObjectId)
  ) {
    throw new AppError(
      "Forbidden: you can only update your own homework.",
      403
    );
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

  const nextAssigned = input.assignedDate ?? existing.assignedDate;
  const nextDue = input.dueDate ?? existing.dueDate;
  validateHomeworkDates(nextAssigned, nextDue);

  const updateFields: Partial<Homework> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updateFields.title = input.title;
  if (input.description !== undefined)
    updateFields.description = input.description;
  if (input.subject !== undefined) updateFields.subject = input.subject;
  if (input.classId !== undefined) updateFields.classId = targetClassId;
  if (input.assignedDate !== undefined)
    updateFields.assignedDate = input.assignedDate;
  if (input.dueDate !== undefined) updateFields.dueDate = input.dueDate;
  if (input.attachments !== undefined)
    updateFields.attachments = input.attachments;
  if (input.status !== undefined) updateFields.status = input.status;

  const updated = await collection.findOneAndUpdate(
    { _id: homeworkObjectId },
    { $set: updateFields },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError("Homework not found.", 404);
  }

  const hydrated = await hydrateHomeworks([updated]);
  return hydrated[0];
}

export async function updateHomeworkStatus(
  actor: HomeworkActor,
  id: string,
  status: HomeworkStatus
): Promise<HomeworkResponse> {
  return updateHomework(actor, id, { status });
}

export async function deleteHomework(
  actor: HomeworkActor,
  id: string
): Promise<void> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  const homeworkObjectId = parseObjectId(id, "homework id");
  const collection = getHomeworksCollection();
  const existing = await collection.findOne({ _id: homeworkObjectId });

  if (!existing) {
    throw new AppError("Homework not found.", 404);
  }

  const actorObjectId = parseObjectId(actor.userId, "userId");
  if (
    actor.role === USER_ROLES.TEACHER &&
    !existing.teacherId.equals(actorObjectId)
  ) {
    throw new AppError(
      "Forbidden: you can only delete your own homework.",
      403
    );
  }

  await collection.deleteOne({ _id: homeworkObjectId });
}
