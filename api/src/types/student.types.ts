import { ObjectId } from "mongodb";

export const STUDENT_GENDERS = ["male", "female", "other"] as const;

export type StudentGender = (typeof STUDENT_GENDERS)[number];

export const STUDENT_STATUSES = ["pending", "active", "inactive"] as const;

export type StudentStatus = (typeof STUDENT_STATUSES)[number];

export interface StudentAssignmentHistoryEntry {
  studentId: string;
  classId: ObjectId;
  rollNumber: number;
  academicYear: string;
  assignedBy: ObjectId;
  assignedAt: Date;
}

export interface StudentProfile {
  _id?: ObjectId;
  userId: ObjectId;
  studentId?: string;
  name: string;
  dateOfBirth?: Date;
  gender?: StudentGender;
  classId?: ObjectId;
  rollNumber?: number;
  address?: string;
  admissionDate?: Date;
  status: StudentStatus;
  approvedBy?: ObjectId;
  approvedAt?: Date;
  assignmentHistory?: StudentAssignmentHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStudentInput {
  name: string;
  email: string;
  password: string;
  studentId: string;
  dateOfBirth: Date;
  gender: StudentGender;
  classId: string;
  rollNumber: number;
  address?: string;
  admissionDate: Date;
}

export interface UpdateStudentInput {
  name?: string;
  dateOfBirth?: Date;
  gender?: StudentGender;
  classId?: string;
  rollNumber?: number;
  address?: string;
  admissionDate?: Date;
  status?: StudentStatus;
}

export interface AssignStudentAcademicInput {
  studentId: string;
  classId: string;
  rollNumber: number;
  parentId?: string;
  relation?: "Father" | "Mother" | "Guardian";
}

export interface StudentResponse {
  id: string;
  userId: string;
  studentId: string;
  name: string;
  dateOfBirth?: Date;
  gender?: StudentGender;
  classId: string;
  rollNumber: number;
  address?: string;
  admissionDate?: Date;
  status: StudentStatus;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface PendingStudentItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  status: StudentStatus;
  registeredAt: Date;
  hasAssignment: boolean;
  studentId?: string;
  classId?: string;
  className?: string;
  classSection?: string;
  academicYear?: string;
  rollNumber?: number;
}

export interface PaginatedPendingStudentsResult {
  items: PendingStudentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedStudentsResult {
  items: StudentResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface StudentMeResponse {
  userId: string;
  name: string;
  email: string;
  accountStatus: string;
  profileId?: string;
  studentId?: string;
  classId?: string;
  className?: string;
  classSection?: string;
  academicYear?: string;
  rollNumber?: number;
  approvedAt?: Date;
}
