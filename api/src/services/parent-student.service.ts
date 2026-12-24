import { Collection, MongoServerError, ObjectId, WithId } from "mongodb";
import { getDB } from "../config/db";
import { USER_ROLES } from "../constants/roles";
import {
  LinkedParentItem,
  LinkedStudentItem,
  LinkedUserSummary,
  LinkParentStudentInput,
  PARENT_RELATIONS,
  ParentRelation,
  ParentStudent,
} from "../types/parent-student.types";
import { User } from "../types/user.types";
import { getUsersCollection } from "./user.service";

const PARENT_STUDENT_COLLECTION = "parent_student";

export class ParentStudentError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ParentStudentError";
    this.statusCode = statusCode;
  }
}

let indexesEnsured = false;

export function getParentStudentCollection(): Collection<ParentStudent> {
  return getDB().collection<ParentStudent>(PARENT_STUDENT_COLLECTION);
}

async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const collection = getParentStudentCollection();
  await collection.createIndex(
    { parentId: 1, studentId: 1 },
    { unique: true, name: "unique_parent_student" }
  );
  await collection.createIndex(
    { studentId: 1 },
    { name: "idx_parent_student_student_id" }
  );
  indexesEnsured = true;
}

function parseObjectId(id: string, fieldName: string): ObjectId {
  if (!ObjectId.isValid(id)) {
    throw new ParentStudentError(`Invalid ${fieldName} format.`, 400);
  }

  return new ObjectId(id);
}

export function isValidParentRelation(value: unknown): value is ParentRelation {
  return (
    typeof value === "string" &&
    PARENT_RELATIONS.some((relation) => relation === value)
  );
}

function toLinkedUserSummary(user: WithId<User>): LinkedUserSummary {
  return {
    id: user._id.toHexString(),
    name: user.name,
    email: user.email,
    role: user.role,
    image: user.image,
    phone: user.phone,
    status: user.status,
  };
}

export async function linkParentToStudent(
  input: LinkParentStudentInput
): Promise<WithId<ParentStudent>> {
  await ensureIndexes();

  const parentObjectId = parseObjectId(input.parentId, "parentId");
  const studentObjectId = parseObjectId(input.studentId, "studentId");

  if (parentObjectId.equals(studentObjectId)) {
    throw new ParentStudentError(
      "Parent and student cannot be the same user.",
      400
    );
  }

  const usersCollection = getUsersCollection();
  const [parentUser, studentUser] = await Promise.all([
    usersCollection.findOne({ _id: parentObjectId }),
    usersCollection.findOne({ _id: studentObjectId }),
  ]);

  if (!parentUser) {
    throw new ParentStudentError("Referenced parent user not found.", 404);
  }

  if (parentUser.role !== USER_ROLES.PARENT) {
    throw new ParentStudentError(
      "Referenced parent user does not have the parent role.",
      400
    );
  }

  if (!studentUser) {
    throw new ParentStudentError("Referenced student user not found.", 404);
  }

  if (studentUser.role !== USER_ROLES.STUDENT) {
    throw new ParentStudentError(
      "Referenced student user does not have the student role.",
      400
    );
  }

  const collection = getParentStudentCollection();
  const existing = await collection.findOne({
    parentId: parentObjectId,
    studentId: studentObjectId,
  });

  if (existing) {
    throw new ParentStudentError(
      "This parent is already linked to the student.",
      409
    );
  }

  const now = new Date();
  const doc: ParentStudent = {
    parentId: parentObjectId,
    studentId: studentObjectId,
    relation: input.relation,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await collection.insertOne(doc);
    return {
      _id: result.insertedId,
      ...doc,
    };
  } catch (error: unknown) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new ParentStudentError(
        "This parent is already linked to the student.",
        409
      );
    }
    throw error;
  }
}

export async function getStudentsByParentId(
  parentId: string
): Promise<LinkedStudentItem[]> {
  await ensureIndexes();

  const parentObjectId = parseObjectId(parentId, "parentId");
  const relationships = await getParentStudentCollection()
    .find({ parentId: parentObjectId })
    .sort({ createdAt: -1 })
    .toArray();

  if (relationships.length === 0) {
    return [];
  }

  const studentIds = relationships.map((rel) => rel.studentId);
  const students = await getUsersCollection()
    .find(
      { _id: { $in: studentIds }, role: USER_ROLES.STUDENT },
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          image: 1,
          phone: 1,
          status: 1,
        },
      }
    )
    .toArray();

  const studentMap = new Map<string, WithId<User>>();
  for (const student of students) {
    studentMap.set(student._id.toHexString(), student);
  }

  const items: LinkedStudentItem[] = [];
  for (const rel of relationships) {
    const student = studentMap.get(rel.studentId.toHexString());
    if (student) {
      items.push({
        relationshipId: rel._id.toHexString(),
        relation: rel.relation,
        student: toLinkedUserSummary(student),
        createdAt: rel.createdAt,
        updatedAt: rel.updatedAt,
      });
    }
  }

  return items;
}

export async function getParentsByStudentId(
  studentId: string
): Promise<LinkedParentItem[]> {
  await ensureIndexes();

  const studentObjectId = parseObjectId(studentId, "studentId");
  const studentExists = await getUsersCollection().findOne(
    { _id: studentObjectId, role: USER_ROLES.STUDENT },
    { projection: { _id: 1 } }
  );

  if (!studentExists) {
    throw new ParentStudentError("Student not found.", 404);
  }

  const relationships = await getParentStudentCollection()
    .find({ studentId: studentObjectId })
    .sort({ createdAt: -1 })
    .toArray();

  if (relationships.length === 0) {
    return [];
  }

  const parentIds = relationships.map((rel) => rel.parentId);
  const parents = await getUsersCollection()
    .find(
      { _id: { $in: parentIds }, role: USER_ROLES.PARENT },
      {
        projection: {
          name: 1,
          email: 1,
          role: 1,
          image: 1,
          phone: 1,
          status: 1,
        },
      }
    )
    .toArray();

  const parentMap = new Map<string, WithId<User>>();
  for (const parent of parents) {
    parentMap.set(parent._id.toHexString(), parent);
  }

  const items: LinkedParentItem[] = [];
  for (const rel of relationships) {
    const parent = parentMap.get(rel.parentId.toHexString());
    if (parent) {
      items.push({
        relationshipId: rel._id.toHexString(),
        relation: rel.relation,
        parent: toLinkedUserSummary(parent),
        createdAt: rel.createdAt,
        updatedAt: rel.updatedAt,
      });
    }
  }

  return items;
}

export async function isParentLinkedToStudent(
  parentId: string,
  studentId: string
): Promise<boolean> {
  if (!ObjectId.isValid(parentId) || !ObjectId.isValid(studentId)) {
    return false;
  }

  await ensureIndexes();
  const relationship = await getParentStudentCollection().findOne(
    {
      parentId: new ObjectId(parentId),
      studentId: new ObjectId(studentId),
    },
    { projection: { _id: 1 } }
  );

  return relationship !== null;
}

export async function unlinkParentFromStudent(
  relationshipId: string
): Promise<void> {
  await ensureIndexes();

  const objectId = parseObjectId(relationshipId, "relationship id");
  const result = await getParentStudentCollection().deleteOne({ _id: objectId });

  if (result.deletedCount === 0) {
    throw new ParentStudentError("Parent-student relationship not found.", 404);
  }
}
