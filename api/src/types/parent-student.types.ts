import { ObjectId } from "mongodb";
import { UserRole, UserStatus } from "./user.types";

export const PARENT_RELATIONS = ["Father", "Mother", "Guardian"] as const;

export type ParentRelation = (typeof PARENT_RELATIONS)[number];

export interface ParentStudent {
  _id?: ObjectId;
  parentId: ObjectId;
  studentId: ObjectId;
  relation: ParentRelation;
  createdAt: Date;
  updatedAt: Date;
}

export interface LinkParentStudentInput {
  parentId: string;
  studentId: string;
  relation: ParentRelation;
}

export interface LinkedUserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string;
  phone?: string;
  status: UserStatus;
}

export interface LinkedStudentItem {
  relationshipId: string;
  relation: ParentRelation;
  student: LinkedUserSummary;
  createdAt: Date;
  updatedAt: Date;
}

export interface LinkedParentItem {
  relationshipId: string;
  relation: ParentRelation;
  parent: LinkedUserSummary;
  createdAt: Date;
  updatedAt: Date;
}
