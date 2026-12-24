import { ObjectId } from "mongodb";

export const STUDENT_GENDERS = ["male", "female", "other"] as const;

export type StudentGender = (typeof STUDENT_GENDERS)[number];

export const STUDENT_STATUSES = ["active", "inactive"] as const;

export type StudentStatus = (typeof STUDENT_STATUSES)[number];

export interface StudentProfile {
  _id?: ObjectId;
  userId: ObjectId;
  studentId: string;
  name: string;
  dateOfBirth: Date;
  gender: StudentGender;
  classId: ObjectId;
  rollNumber: number;
  address?: string;
  admissionDate: Date;
  status: StudentStatus;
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

export interface StudentResponse {
  id: string;
  userId: string;
  studentId: string;
  name: string;
  dateOfBirth: Date;
  gender: StudentGender;
  classId: string;
  rollNumber: number;
  address?: string;
  admissionDate: Date;
  status: StudentStatus;
  createdAt: Date;
  updatedAt: Date;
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
