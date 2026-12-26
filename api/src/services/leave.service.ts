import { Collection, ObjectId, WithId } from "mongodb";
import { getDB } from "../config/db";
import { USER_ROLES, UserRole } from "../constants/roles";
import { SchoolClass } from "../types/class.types";
import {
  LEAVE_STATUSES,
  LeaveApplication,
  LeaveApplicationResponse,
  LeaveFilters,
  LeaveStatus,
  LeaveSummaryResult,
  PaginatedLeaveResult,
  ReviewLeaveInput,
  SubmitLeaveInput,
  UpdateLeaveInput,
} from "../types/leave.types";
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

const LEAVE_COLLECTION = "leave_applications";

let indexesEnsured = false;

export interface LeaveActor {
  userId: string;
  role: UserRole;
}

export function getLeaveCollection(): Collection<LeaveApplication> {
  return getDB().collection<LeaveApplication>(LEAVE_COLLECTION);
}

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const collection = getLeaveCollection();
  await collection.createIndex(
    { studentId: 1, status: 1, startDate: -1 },
    { name: "idx_leave_student_status_date" }
  );
  await collection.createIndex(
    { classId: 1, status: 1, startDate: -1 },
    { name: "idx_leave_class_status_date" }
  );
  await collection.createIndex(
    { applicantId: 1, createdAt: -1 },
    { name: "idx_leave_applicant_created" }
  );
  await collection.createIndex(
    { status: 1, createdAt: -1 },
    { name: "idx_leave_status_created" }
  );
  indexesEnsured = true;
}

export function isValidLeaveStatus(value: unknown): value is LeaveStatus {
  return (
    typeof value === "string" &&
    LEAVE_STATUSES.some((status) => status === value)
  );
}

function validateDateRange(startDate: string, endDate: string): void {
  if (!isValidDiaryDate(startDate) || !isValidDiaryDate(endDate)) {
    throw new AppError(
      "startDate and endDate must be valid YYYY-MM-DD dates.",
      400
    );
  }

  if (endDate < startDate) {
    throw new AppError("endDate cannot be before startDate.", 400);
  }
}

async function hydrateLeaveApplications(
  docs: WithId<LeaveApplication>[]
): Promise<LeaveApplicationResponse[]> {
  if (docs.length === 0) {
    return [];
  }

  const studentIds = Array.from(
    new Set(docs.map((d) => d.studentId.toHexString()))
  ).map((id) => new ObjectId(id));

  const classIds = Array.from(
    new Set(docs.map((d) => d.classId.toHexString()))
  ).map((id) => new ObjectId(id));

  const userIdStrings = new Set<string>();
  for (const d of docs) {
    userIdStrings.add(d.applicantId.toHexString());
    if (d.reviewedBy) {
      userIdStrings.add(d.reviewedBy.toHexString());
    }
  }
  const userIds = Array.from(userIdStrings).map((id) => new ObjectId(id));

  const [students, classes, users] = await Promise.all([
    getStudentsCollection()
      .find({ _id: { $in: studentIds } })
      .toArray(),
    getClassesCollection()
      .find({ _id: { $in: classIds } })
      .toArray(),
    getUsersCollection()
      .find({ _id: { $in: userIds } }, { projection: { name: 1 } })
      .toArray(),
  ]);

  const studentMap = new Map<string, WithId<StudentProfile>>();
  for (const s of students) {
    studentMap.set(s._id.toHexString(), s);
  }

  const classMap = new Map<string, WithId<SchoolClass>>();
  for (const c of classes) {
    classMap.set(c._id.toHexString(), c);
  }

  const userMap = new Map<string, WithId<User>>();
  for (const u of users) {
    userMap.set(u._id.toHexString(), u);
  }

  return docs.map((doc) => {
    const stu = studentMap.get(doc.studentId.toHexString());
    const cls = classMap.get(doc.classId.toHexString());
    const applicant = userMap.get(doc.applicantId.toHexString());
    const reviewer = doc.reviewedBy
      ? userMap.get(doc.reviewedBy.toHexString())
      : undefined;

    return {
      id: doc._id.toHexString(),
      studentId: doc.studentId.toHexString(),
      admissionId: stu?.studentId ?? "-",
      studentName: stu?.name ?? "Unknown Student",
      rollNumber: stu?.rollNumber ?? 0,
      classId: doc.classId.toHexString(),
      className: cls?.name ?? "Unknown Class",
      classSection: cls?.section ?? "-",
      applicantId: doc.applicantId.toHexString(),
      applicantName: applicant?.name ?? "Unknown",
      applicantRole: doc.applicantRole,
      startDate: doc.startDate,
      endDate: doc.endDate,
      reason: doc.reason,
      description: doc.description,
      supportingDocumentUrl: doc.supportingDocumentUrl,
      status: doc.status,
      reviewedBy: doc.reviewedBy?.toHexString(),
      reviewerName: reviewer?.name,
      reviewNote: doc.reviewNote,
      reviewedAt: doc.reviewedAt,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  });
}

export async function submitLeaveApplication(
  actor: LeaveActor,
  input: SubmitLeaveInput
): Promise<LeaveApplicationResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.STUDENT &&
    actor.role !== USER_ROLES.PARENT
  ) {
    throw new AppError(
      "Forbidden: only students and parents can submit leave applications.",
      403
    );
  }

  validateDateRange(input.startDate, input.endDate);

  const actorObjectId = parseObjectId(actor.userId, "userId");
  let studentProfile: WithId<StudentProfile> | null = null;

  if (actor.role === USER_ROLES.STUDENT) {
    const studentUser = await getUsersCollection().findOne(
      { _id: actorObjectId },
      { projection: { status: 1 } }
    );

    studentProfile = await getStudentsCollection().findOne({
      userId: actorObjectId,
      status: "active",
    });

    if (!studentUser || studentUser.status !== "active" || !studentProfile) {
      throw new AppError(
        "Forbidden: your student account is pending admin approval or inactive.",
        403
      );
    }

    if (input.studentId) {
      const requestedId = parseObjectId(input.studentId, "studentId");
      if (
        !requestedId.equals(studentProfile._id) &&
        !requestedId.equals(actorObjectId)
      ) {
        throw new AppError(
          "Forbidden: students can only submit leave applications for themselves.",
          403
        );
      }
    }
  } else {
    if (!input.studentId) {
      throw new AppError("studentId is required for parent submissions.", 400);
    }

    const requestedId = parseObjectId(input.studentId, "studentId");
    const linkedDirect = await isParentLinkedToStudent(
      actor.userId,
      requestedId.toHexString()
    );

    if (linkedDirect) {
      studentProfile = await getStudentsCollection().findOne({
        userId: requestedId,
        status: "active",
      });
    } else {
      const byProfile = await getStudentsCollection().findOne({
        _id: requestedId,
        status: "active",
      });
      if (
        byProfile &&
        (await isParentLinkedToStudent(
          actor.userId,
          byProfile.userId.toHexString()
        ))
      ) {
        studentProfile = byProfile;
      } else {
        throw new AppError(
          "Forbidden: you can only submit leave applications for your linked children.",
          403
        );
      }
    }

    if (!studentProfile) {
      throw new AppError("Active student profile not found for child.", 404);
    }
  }

  if (!studentProfile.classId) {
    throw new AppError("Student is not assigned to an active class.", 400);
  }

  const now = new Date();
  const doc: LeaveApplication = {
    studentId: studentProfile._id,
    classId: studentProfile.classId,
    applicantId: actorObjectId,
    applicantRole: actor.role,
    startDate: input.startDate,
    endDate: input.endDate,
    reason: input.reason,
    description: input.description?.trim() || undefined,
    supportingDocumentUrl: input.supportingDocumentUrl?.trim() || undefined,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };

  const result = await getLeaveCollection().insertOne(doc);
  const hydrated = await hydrateLeaveApplications([
    { _id: result.insertedId, ...doc },
  ]);
  return hydrated[0];
}

async function resolveLeaveScope(
  actor: LeaveActor,
  filters: LeaveFilters
): Promise<{
  classIds: ObjectId[] | null;
  studentProfileIds: ObjectId[] | null;
}> {
  if (actor.role === USER_ROLES.ADMIN) {
    return {
      classIds: filters.classId
        ? [parseObjectId(filters.classId, "classId")]
        : null,
      studentProfileIds: filters.studentId
        ? [parseObjectId(filters.studentId, "studentId")]
        : null,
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

    let classIds = assignedIds;
    if (filters.classId) {
      const requestedId = parseObjectId(filters.classId, "classId");
      if (!assignedIds.some((id) => id.equals(requestedId))) {
        throw new AppError(
          "Forbidden: you are not authorized to view leave applications for this class.",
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
    const [studentUser, profile] = await Promise.all([
      getUsersCollection().findOne(
        { _id: studentUserId },
        { projection: { status: 1 } }
      ),
      getStudentsCollection().findOne(
        { userId: studentUserId, status: "active" },
        { projection: { _id: 1 } }
      ),
    ]);

    if (!studentUser || studentUser.status !== "active" || !profile) {
      throw new AppError(
        "Forbidden: your student account is pending admin approval or inactive.",
        403
      );
    }

    if (filters.studentId) {
      const requestedId = parseObjectId(filters.studentId, "studentId");
      if (
        !requestedId.equals(profile._id) &&
        !requestedId.equals(studentUserId)
      ) {
        throw new AppError(
          "Forbidden: students can only view their own leave applications.",
          403
        );
      }
    }

    return { classIds: null, studentProfileIds: [profile._id] };
  }

  if (actor.role === USER_ROLES.PARENT) {
    let targetChildUserIds: ObjectId[] = [];

    if (filters.studentId) {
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
            "Forbidden: you can only view leave applications for your linked children.",
            403
          );
        }
        targetChildUserIds = [profile.userId];
      }
    } else {
      const children = await getStudentsByParentId(actor.userId);
      targetChildUserIds = children.map((c) => new ObjectId(c.student.id));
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

export async function listLeaveApplications(
  actor: LeaveActor,
  filters: LeaveFilters
): Promise<PaginatedLeaveResult> {
  await ensureIndexes();

  if (filters.date && !isValidDiaryDate(filters.date)) {
    throw new AppError("date must be a valid YYYY-MM-DD date.", 400);
  }

  const scope = await resolveLeaveScope(actor, filters);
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
    status?: LeaveStatus;
    startDate?: { $lte: string };
    endDate?: { $gte: string };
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

  if (filters.status) {
    query.status = filters.status;
  }

  if (filters.date) {
    query.startDate = { $lte: filters.date };
    query.endDate = { $gte: filters.date };
  }

  const page = filters.page && filters.page > 0 ? filters.page : 1;
  const limit =
    filters.limit && filters.limit > 0 ? Math.min(filters.limit, 100) : 20;
  const skip = (page - 1) * limit;

  const collection = getLeaveCollection();
  const [docs, total] = await Promise.all([
    collection
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(query),
  ]);

  return {
    items: await hydrateLeaveApplications(docs),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getLeaveApplicationById(
  actor: LeaveActor,
  id: string
): Promise<LeaveApplicationResponse> {
  await ensureIndexes();

  const leaveObjectId = parseObjectId(id, "leave application id");
  const doc = await getLeaveCollection().findOne({ _id: leaveObjectId });

  if (!doc) {
    throw new AppError("Leave application not found.", 404);
  }

  if (actor.role !== USER_ROLES.ADMIN) {
    const scope = await resolveLeaveScope(actor, {});
    const classAllowed =
      scope.classIds === null ||
      scope.classIds.some((cid) => cid.equals(doc.classId));
    const studentAllowed =
      scope.studentProfileIds === null ||
      scope.studentProfileIds.some((sid) => sid.equals(doc.studentId));

    if (!classAllowed || !studentAllowed) {
      throw new AppError(
        "Forbidden: you do not have permission to view this leave application.",
        403
      );
    }
  }

  const hydrated = await hydrateLeaveApplications([doc]);
  return hydrated[0];
}

export async function updatePendingLeaveApplication(
  actor: LeaveActor,
  id: string,
  input: UpdateLeaveInput
): Promise<LeaveApplicationResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.STUDENT &&
    actor.role !== USER_ROLES.PARENT
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  const leaveObjectId = parseObjectId(id, "leave application id");
  const collection = getLeaveCollection();
  const existing = await collection.findOne({ _id: leaveObjectId });

  if (!existing) {
    throw new AppError("Leave application not found.", 404);
  }

  const actorObjectId = parseObjectId(actor.userId, "userId");
  if (!existing.applicantId.equals(actorObjectId)) {
    throw new AppError(
      "Forbidden: you can only edit your own pending leave applications.",
      403
    );
  }

  if (existing.status !== "pending") {
    throw new AppError(
      "Reviewed applications cannot be edited.",
      409
    );
  }

  const targetStart = input.startDate ?? existing.startDate;
  const targetEnd = input.endDate ?? existing.endDate;
  validateDateRange(targetStart, targetEnd);

  const updateFields: Partial<LeaveApplication> = {
    updatedAt: new Date(),
  };

  if (input.startDate !== undefined) updateFields.startDate = input.startDate;
  if (input.endDate !== undefined) updateFields.endDate = input.endDate;
  if (input.reason !== undefined) updateFields.reason = input.reason;
  if (input.description !== undefined) {
    updateFields.description = input.description.trim() || undefined;
  }
  if (input.supportingDocumentUrl !== undefined) {
    updateFields.supportingDocumentUrl =
      input.supportingDocumentUrl.trim() || undefined;
  }

  const updated = await collection.findOneAndUpdate(
    { _id: leaveObjectId, status: "pending" },
    { $set: updateFields },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError("Leave application could not be updated.", 409);
  }

  const hydrated = await hydrateLeaveApplications([updated]);
  return hydrated[0];
}

export async function cancelPendingLeaveApplication(
  actor: LeaveActor,
  id: string
): Promise<void> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.STUDENT &&
    actor.role !== USER_ROLES.PARENT
  ) {
    throw new AppError("Forbidden: insufficient permissions.", 403);
  }

  const leaveObjectId = parseObjectId(id, "leave application id");
  const collection = getLeaveCollection();
  const existing = await collection.findOne({ _id: leaveObjectId });

  if (!existing) {
    throw new AppError("Leave application not found.", 404);
  }

  const actorObjectId = parseObjectId(actor.userId, "userId");
  if (!existing.applicantId.equals(actorObjectId)) {
    throw new AppError(
      "Forbidden: you can only cancel your own pending leave applications.",
      403
    );
  }

  if (existing.status !== "pending") {
    throw new AppError(
      "Reviewed applications cannot be cancelled.",
      409
    );
  }

  await collection.deleteOne({ _id: leaveObjectId, status: "pending" });
}

export async function reviewLeaveApplication(
  actor: LeaveActor,
  id: string,
  input: ReviewLeaveInput
): Promise<LeaveApplicationResponse> {
  await ensureIndexes();

  if (
    actor.role !== USER_ROLES.TEACHER &&
    actor.role !== USER_ROLES.ADMIN
  ) {
    throw new AppError(
      "Forbidden: only teachers and admins can review leave applications.",
      403
    );
  }

  const leaveObjectId = parseObjectId(id, "leave application id");
  const collection = getLeaveCollection();
  const existing = await collection.findOne({ _id: leaveObjectId });

  if (!existing) {
    throw new AppError("Leave application not found.", 404);
  }

  const actorObjectId = parseObjectId(actor.userId, "userId");
  if (actor.role === USER_ROLES.TEACHER) {
    const schoolClass = await getClassesCollection().findOne(
      { _id: existing.classId },
      { projection: { classTeacherId: 1 } }
    );
    if (
      !schoolClass?.classTeacherId ||
      !schoolClass.classTeacherId.equals(actorObjectId)
    ) {
      throw new AppError(
        "Forbidden: you are not authorized to review leave applications for this class.",
        403
      );
    }
  }

  if (existing.status !== "pending") {
    throw new AppError(
      "Only pending applications can be reviewed.",
      409
    );
  }

  const now = new Date();
  const updated = await collection.findOneAndUpdate(
    { _id: leaveObjectId, status: "pending" },
    {
      $set: {
        status: input.status,
        reviewedBy: actorObjectId,
        reviewNote: input.reviewNote?.trim() || undefined,
        reviewedAt: now,
        updatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new AppError("Only pending applications can be reviewed.", 409);
  }

  const hydrated = await hydrateLeaveApplications([updated]);
  return hydrated[0];
}

export async function getLeaveApplicationSummary(
  actor: LeaveActor,
  filters: LeaveFilters
): Promise<LeaveSummaryResult> {
  await ensureIndexes();

  const scope = await resolveLeaveScope(actor, filters);
  if (
    (scope.classIds !== null && scope.classIds.length === 0) ||
    (scope.studentProfileIds !== null && scope.studentProfileIds.length === 0)
  ) {
    return { total: 0, pending: 0, approved: 0, rejected: 0 };
  }

  const query: {
    classId?: { $in: ObjectId[] };
    studentId?: { $in: ObjectId[] };
  } = {};

  if (scope.classIds !== null) {
    query.classId = { $in: scope.classIds };
  }
  if (scope.studentProfileIds !== null) {
    query.studentId = { $in: scope.studentProfileIds };
  }

  const docs = await getLeaveCollection()
    .find(query, { projection: { status: 1 } })
    .toArray();

  let pending = 0;
  let approved = 0;
  let rejected = 0;

  for (const doc of docs) {
    if (doc.status === "pending") pending += 1;
    else if (doc.status === "approved") approved += 1;
    else if (doc.status === "rejected") rejected += 1;
  }

  return {
    total: docs.length,
    pending,
    approved,
    rejected,
  };
}
