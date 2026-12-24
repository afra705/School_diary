import { ObjectId } from "mongodb";

export const CLASS_STATUSES = ["active", "inactive"] as const;

export type ClassStatus = (typeof CLASS_STATUSES)[number];

export interface SchoolClass {
  _id?: ObjectId;
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: ObjectId;
  status: ClassStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateClassInput {
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: string;
  status?: ClassStatus;
}

export interface UpdateClassInput {
  name?: string;
  section?: string;
  academicYear?: string;
  classTeacherId?: string | null;
  status?: ClassStatus;
}

export interface ClassResponse {
  id: string;
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: string;
  status: ClassStatus;
  createdAt: Date;
  updatedAt: Date;
}
