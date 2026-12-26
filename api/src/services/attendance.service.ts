import { Collection, MongoBulkWriteError, ObjectId, WithId } from "mongodb";
import { getDB } from "../config/db";
import { USER_ROLES, UserRole } from "../constants/roles";
import {
  ATTENDANCE_STATUSES,
  AttendanceFilters,
  AttendanceRecord,
  AttendanceResponse,
  AttendanceStatus,
  AttendanceSummaryResult,
  MonthlyAttendanceItem,
  PaginatedAttendanceResult,
  SubmitClassAttendanceInput,
  UpdateAttendanceInput,
} from "../types/attendance.types";
import { SchoolClass } from "../types/class.types";
import { StudentProfile } from "../types/student.types";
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

const ATTENDANCE_COLLECTION = "attendance";

let indexesEnsured = false;

export interface AttendanceActor {
  userId: string;
  role: UserRole;
}

export function getAttendanceCollection(): Collection<AttendanceRecord> {
  return getDB().collection<AttendanceRecord>(ATTENDANCE_COLLECTION);
}

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const collection = getAttendanceCollection();
  await collection.createIndex(
    { studentId: 1, classId: 1, attendanceDate: 1 },
    { unique: true, name: "unique_student_class_date_attendance" }
  );
  await collection.createIndex(
    { classId: 1, attendanceDate: -1 },
    { name: "idx_attendance_class_date" }
  );
  await collection.createIndex(
    { studentId: 1, attendanceDate: -1 },
    { name: "idx_attendance_student_date" }
  );
  await collection.createIndex(
    { recordedBy: 1, attendanceDate: -1 },
    { name: "idx_attendance_teacher_date" }
  );
  indexesEnsured = true;
}

export function isValidAttendanceStatus(
  value: unknown
): value is AttendanceStatus {
  return (
    typeof value === "string" &&
    ATTENDANCE_STATUSES.some((status) => status === value)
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

async function hydrateAttendanceRecords(
  docs: WithId<AttendanceRecord>[]
): Promise<AttendanceResponse[]> {
  if (docs.length === 0) {
    return [];
  }

  const studentIds = Array.from(
    new Set(docs.map((d) => d.studentId.toHexString()))
  ).map((id) => new ObjectId(id));

  const classIds = Array.from(
    new Set(docs.map((d) => d.classId.toHexString()))
  ).map((id) => new ObjectId(id));

  const teacherIds = Array.from(
    new Set(docs.map((d) => d.recordedBy.toHexString()))
  ).map((id) => new ObjectId(id));

  const [students, classes, teachers] = await Promise.all([
    getStudentsCollection()
      .find({ _id: { $in: studentIds } })
      .toArray(),
    getClassesCollection()
      .find({ _id: { $in: classIds } })
      .toArray(),
    getUsersCollection()
      .find({ _id: { $in: teacherIds } }, { projection: { name: 1 } })
      .toArray(),
  ]);

  const studentMap = new Map<string, WithId<StudentProfile>>();
  for (const stu of students) {
    studentMap.set(stu._id.toHexString(), stu);
  }

  const classMap = new Map<string, WithId<SchoolClass>>();
  for (const cls of classes) {
    classMap.set(cls._id.toHexString(), cls);
  }

  const teacherMap = new Map<string, WithId<User>>();
  for (const teacher of teachers) {
    teacherMap.set(teacher._id.toHexString(), teacher);
  }

  return docs.map((doc) => {
    const stu = studentMap.get(doc.studentId.toHexString());
    const cls = classMap.get(doc.classId.toHexString());
    const teacher = teacherMap.get(doc.recordedBy.toHexString());

    return {
      id: doc._id.toHexString(),
      studentId: doc.studentId.toHexString(),
      admissionId: stu?.studentId ?? "-",
      studentName: stu?.name ?? "Unknown Student",
      rollNumber: stu?.rollNumber ?? 0,
      classId: doc.classId.toHexString(),
      className: cls?.name ?? "Unknown Class",
      classSection: cls?.section ?? "-",
      academicYear: cls?.academicYear ?? "-",
      attendanceDate: doc.attendanceDate,
      status: doc.status,
      remarks: doc.remarks,
      recordedBy: doc.recordedBy.toHexString(),
      recordedByName: teacher?.name ?? "Unknown",
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  });
}

export async function submitClassAttendance(
  actor: AttendanceActor,
  input: SubmitClassAttendanceInput
): Promise<AttendanceResponse[]> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  if (!isValidDiaryDate(input.attendanceDate)) {
    throw new AppError(
      "attendanceDate must be a valid YYYY-MM-DD date.",
      400
    );
  }

  if (!Array.isArray(input.entries) || input.entries.length === 0) {
    throw new AppError("At least one student attendance entry is required.", 400);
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

  const uniqueStudentIdSet = new Set<string>();
  const studentObjectIds: ObjectId[] = [];
  for (const entry of input.entries) {
    const stuObjId = parseObjectId(entry.studentId, "studentId");
    const hex = stuObjId.toHexString();
    if (uniqueStudentIdSet.has(hex)) {
      throw new AppError(
        "Duplicate studentId found in attendance submission.",
        400
      );
    }
    uniqueStudentIdSet.add(hex);
    studentObjectIds.push(stuObjId);
  }

  const validStudents = await getStudentsCollection()
    .find({
      _id: { $in: studentObjectIds },
      classId: schoolClass._id,
      status: "active",
    })
    .toArray();

  if (validStudents.length !== studentObjectIds.length) {
    throw new AppError(
      "One or more students do not exist, are inactive, or do not belong to the selected class.",
      400
    );
  }

  const existingRecords = await getAttendanceCollection()
    .find(
      {
        classId: schoolClass._id,
        attendanceDate: input.attendanceDate,
        studentId: { $in: studentObjectIds },
      },
      { projection: { _id: 1 } }
    )
    .toArray();

  if (existingRecords.length > 0) {
    throw new AppError(
      "Attendance has already been submitted for one or more students on this date.",
      409
    );
  }

  const now = new Date();
  const docs: AttendanceRecord[] = input.entries.map((entry) => ({
    studentId: new ObjectId(entry.studentId),
    classId: schoolClass._id,
    attendanceDate: input.attendanceDate,
    status: entry.status,
    remarks: entry.remarks?.trim() || undefined,
    recordedBy: actorObjectId,
    createdAt: now,
    updatedAt: now,
  }));

  try {
    const result = await getAttendanceCollection().insertMany(docs, {
      ordered: true,
    });
    const insertedDocs: WithId<AttendanceRecord>[] = docs.map((doc, idx) => ({
      _id: result.insertedIds[idx],
      ...doc,
    }));
    return hydrateAttendanceRecords(insertedDocs);
  } catch (error: unknown) {
    if (error instanceof MongoBulkWriteError && error.code === 11000) {
      throw new AppError(
        "Attendance has already been submitted for one or more students on this date.",
        409
      );
    }
    throw error;
  }
}

async function resolveAttendanceScope(
  actor: AttendanceActor,
  filters: AttendanceFilters
): Promise<{
  classIds: ObjectId[] | null;
  studentProfileIds: ObjectId[] | null;
}> {
  if (actor.role === USER_ROLES.ADMIN) {
    const classIds = filters.classId
      ? [parseObjectId(filters.classId, "classId")]
      : null;

    let studentProfileIds: ObjectId[] | null = null;
    if (filters.studentId) {
      studentProfileIds = [parseObjectId(filters.studentId, "studentId")];
    }

    return { classIds, studentProfileIds };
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

    let classIds = assignedIds;
    if (filters.classId) {
      const requestedId = parseObjectId(filters.classId, "classId");
      if (!assignedIds.some((id) => id.equals(requestedId))) {
        throw new AppError(
          "Forbidden: you are not authorized to view attendance for this class.",
          403
        );
      }
      classIds = [requestedId];
    }

    return {
      classIds,
      studentProfileIds: filters.studentId
        ? [parseObjectId(filters.studentId, "studentId")]
        : null,
    };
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
        { projection: { _id: 1 } }
      ),
    ]);

    if (!studentUser || studentUser.status !== "active" || !studentProfile) {
      throw new AppError(
        "Forbidden: your student account is pending admin approval or inactive.",
        403
      );
    }

    if (filters.studentId) {
      const requestedId = parseObjectId(filters.studentId, "studentId");
      if (
        !requestedId.equals(studentProfile._id) &&
        !requestedId.equals(studentUserId)
      ) {
        throw new AppError(
          "Forbidden: students can only view their own attendance.",
          403
        );
      }
    }

    return { classIds: null, studentProfileIds: [studentProfile._id] };
  }

  if (actor.role === USER_ROLES.PARENT) {
    let targetChildUserIds: ObjectId[] = [];

    if (filters.studentId) {
      // Support studentId as Better Auth userId (returned by /parent-students/my-children)
      // or StudentProfile _id by resolving userId first if needed.
      const requestedId = parseObjectId(filters.studentId, "studentId");
      const linkedDirect = await isParentLinkedToStudent(
        actor.userId,
        requestedId.toHexString()
      );

      if (linkedDirect) {
        targetChildUserIds = [requestedId];
      } else {
        const profile = await getStudentsCollection().findOne(
          { _id: requestedId },
          { projection: { userId: 1 } }
        );
        if (
          !profile ||
          !(await isParentLinkedToStudent(
            actor.userId,
            profile.userId.toHexString()
          ))
        ) {
          throw new AppError(
            "Forbidden: you can only view attendance for your linked children.",
            403
          );
        }
        targetChildUserIds = [profile.userId];
      }
    } else {
      const children = await getStudentsByParentId(actor.userId);
      targetChildUserIds = children.map(
        (child) => new ObjectId(child.student.id)
      );
    }

    if (targetChildUserIds.length === 0) {
      return { classIds: null, studentProfileIds: [] };
    }

    const profiles = await getStudentsCollection()
      .find(
        { userId: { $in: targetChildUserIds } },
        { projection: { _id: 1 } }
      )
      .toArray();

    return {
      classIds: null,
      studentProfileIds: profiles.map((p) => p._id),
    };
  }

  throw new AppError("Forbidden: insufficient permissions.", 403);
}

function buildDateQuery(filters: AttendanceFilters):
  | string
  | { $gte?: string; $lte?: string }
  | undefined {
  if (filters.date) {
    if (!isValidDiaryDate(filters.date)) {
      throw new AppError("date must be a valid YYYY-MM-DD date.", 400);
    }
    return filters.date;
  }

  const range: { $gte?: string; $lte?: string } = {};
  if (filters.startDate) {
    if (!isValidDiaryDate(filters.startDate)) {
      throw new AppError("startDate must be a valid YYYY-MM-DD date.", 400);
    }
    range.$gte = filters.startDate;
  }
  if (filters.endDate) {
    if (!isValidDiaryDate(filters.endDate)) {
      throw new AppError("endDate must be a valid YYYY-MM-DD date.", 400);
    }
    range.$lte = filters.endDate;
  }

  return Object.keys(range).length > 0 ? range : undefined;
}

export async function listAttendance(
  actor: AttendanceActor,
  filters: AttendanceFilters
): Promise<PaginatedAttendanceResult> {
  await ensureIndexes();

  const scope = await resolveAttendanceScope(actor, filters);
  if (
    (scope.classIds !== null && scope.classIds.length === 0) ||
    (scope.studentProfileIds !== null && scope.studentProfileIds.length === 0)
  ) {
    return {
      items: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    };
  }

  let searchStudentIds: ObjectId[] | null = null;
  if (filters.search && filters.search.trim() !== "") {
    const q = filters.search.trim();
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const matchingStudents = await getStudentsCollection()
      .find(
        { $or: [{ name: regex }, { studentId: regex }] },
        { projection: { _id: 1 } }
      )
      .toArray();

    searchStudentIds = matchingStudents.map((s) => s._id);
    if (searchStudentIds.length === 0) {
      return {
        items: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
      };
    }
  }

  const query: {
    classId?: { $in: ObjectId[] };
    studentId?: { $in: ObjectId[] };
    recordedBy?: ObjectId;
    attendanceDate?: string | { $gte?: string; $lte?: string };
    status?: AttendanceStatus;
  } = {};

  if (scope.classIds !== null) {
    query.classId = { $in: scope.classIds };
  }

  if (scope.studentProfileIds !== null && searchStudentIds !== null) {
    const allowedSet = new Set(
      scope.studentProfileIds.map((id) => id.toHexString())
    );
    const intersected = searchStudentIds.filter((id) =>
      allowedSet.has(id.toHexString())
    );
    if (intersected.length === 0) {
      return {
        items: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
      };
    }
    query.studentId = { $in: intersected };
  } else if (scope.studentProfileIds !== null) {
    query.studentId = { $in: scope.studentProfileIds };
  } else if (searchStudentIds !== null) {
    query.studentId = { $in: searchStudentIds };
  }

  if (filters.teacherId && actor.role === USER_ROLES.ADMIN) {
    query.recordedBy = parseObjectId(filters.teacherId, "teacherId");
  }

  const dateQuery = buildDateQuery(filters);
  if (dateQuery !== undefined) {
    query.attendanceDate = dateQuery;
  }

  if (filters.status) {
    query.status = filters.status;
  }

  const page = filters.page && filters.page > 0 ? filters.page : 1;
  const limit =
    filters.limit && filters.limit > 0 ? Math.min(filters.limit, 100) : 20;
  const skip = (page - 1) * limit;

  const collection = getAttendanceCollection();
  const [docs, total] = await Promise.all([
    collection
      .find(query)
      .sort({ attendanceDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    items: await hydrateAttendanceRecords(docs),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAttendanceById(
  actor: AttendanceActor,
  id: string
): Promise<AttendanceResponse> {
  await ensureIndexes();

  const recordObjectId = parseObjectId(id, "attendance id");
  const record = await getAttendanceCollection().findOne({
    _id: recordObjectId,
  });

  if (!record) {
    throw new AppError("Attendance record not found.", 404);
  }

  if (actor.role !== USER_ROLES.ADMIN) {
    const scope = await resolveAttendanceScope(actor, {});
    const classAllowed =
      scope.classIds === null ||
      scope.classIds.some((cid) => cid.equals(record.classId));
    const studentAllowed =
      scope.studentProfileIds === null ||
      scope.studentProfileIds.some((sid) => sid.equals(record.studentId));

    if (!classAllowed || !studentAllowed) {
      throw new AppError(
        "Forbidden: you do not have permission to view this attendance record.",
        403
      );
    }
  }

  const hydrated = await hydrateAttendanceRecords([record]);
  return hydrated[0];
}

export async function updateAttendance(
  actor: AttendanceActor,
  id: string,
  input: UpdateAttendanceInput
): Promise<AttendanceResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  const recordObjectId = parseObjectId(id, "attendance id");
  const collection = getAttendanceCollection();
  const existing = await collection.findOne({ _id: recordObjectId });

  if (!existing) {
    throw new AppError("Attendance record not found.", 404);
  }

  if (actor.role === USER_ROLES.TEACHER) {
    const teacherObjectId = parseObjectId(actor.userId, "userId");
    const schoolClass = await getClassesCollection().findOne(
      { _id: existing.classId },
      { projection: { classTeacherId: 1 } }
    );
    if (
      !schoolClass?.classTeacherId ||
      !schoolClass.classTeacherId.equals(teacherObjectId)
    ) {
      throw new AppError(
        "Forbidden: you are not authorized to update attendance for this class.",
        403
      );
    }
  }

  const updateFields: Partial<AttendanceRecord> = {
    updatedAt: new Date(),
  };

  if (input.status !== undefined) {
    updateFields.status = input.status;
  }

  if (input.remarks !== undefined) {
    updateFields.remarks = input.remarks.trim() || undefined;
  }

  const updated = await collection.findOneAndUpdate(
    { _id: recordObjectId },
    { $set: updateFields },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError("Attendance record not found.", 404);
  }

  const hydrated = await hydrateAttendanceRecords([updated]);
  return hydrated[0];
}

export async function getAttendanceSummary(
  actor: AttendanceActor,
  filters: AttendanceFilters
): Promise<AttendanceSummaryResult> {
  await ensureIndexes();

  const scope = await resolveAttendanceScope(actor, filters);
  if (
    (scope.classIds !== null && scope.classIds.length === 0) ||
    (scope.studentProfileIds !== null && scope.studentProfileIds.length === 0)
  ) {
    return {
      total: 0,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
      attendancePercentage: 0,
      monthlyBreakdown: [],
    };
  }

  const query: {
    classId?: { $in: ObjectId[] };
    studentId?: { $in: ObjectId[] };
    attendanceDate?: string | { $gte?: string; $lte?: string };
  } = {};

  if (scope.classIds !== null) {
    query.classId = { $in: scope.classIds };
  }
  if (scope.studentProfileIds !== null) {
    query.studentId = { $in: scope.studentProfileIds };
  }

  const dateQuery = buildDateQuery(filters);
  if (dateQuery !== undefined) {
    query.attendanceDate = dateQuery;
  }

  const docs = await getAttendanceCollection()
    .find(query, { projection: { attendanceDate: 1, status: 1 } })
    .toArray();

  let present = 0;
  let absent = 0;
  let late = 0;
  let excused = 0;

  const monthMap = new Map<
    string,
    { total: number; present: number; absent: number; late: number; excused: number }
  >();

  for (const doc of docs) {
    if (doc.status === "present") present += 1;
    else if (doc.status === "absent") absent += 1;
    else if (doc.status === "late") late += 1;
    else if (doc.status === "excused") excused += 1;

    const monthKey = doc.attendanceDate.slice(0, 7);
    const bucket = monthMap.get(monthKey) ?? {
      total: 0,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };
    bucket.total += 1;
    if (doc.status === "present") bucket.present += 1;
    else if (doc.status === "absent") bucket.absent += 1;
    else if (doc.status === "late") bucket.late += 1;
    else if (doc.status === "excused") bucket.excused += 1;
    monthMap.set(monthKey, bucket);
  }

  const total = docs.length;
  const attendancePercentage =
    total > 0 ? Math.round(((present + late) / total) * 1000) / 10 : 0;

  const monthlyBreakdown: MonthlyAttendanceItem[] = Array.from(
    monthMap.entries()
  )
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, counts]) => ({
      month,
      ...counts,
      percentage:
        counts.total > 0
          ? Math.round(((counts.present + counts.late) / counts.total) * 1000) /
            10
          : 0,
    }));

  return {
    total,
    present,
    absent,
    late,
    excused,
    attendancePercentage,
    monthlyBreakdown,
  };
}
