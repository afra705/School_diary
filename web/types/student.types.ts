export type StudentGender = "male" | "female" | "other";
export type StudentStatus = "active" | "inactive";

export interface StudentItem {
  id: string;
  userId: string;
  studentId: string;
  name: string;
  dateOfBirth: string;
  gender: StudentGender;
  classId: string;
  rollNumber: number;
  address?: string;
  admissionDate: string;
  status: StudentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStudentPayload {
  name: string;
  email: string;
  password: string;
  studentId: string;
  dateOfBirth: string;
  gender: StudentGender;
  classId: string;
  rollNumber: number;
  address?: string;
  admissionDate?: string;
}

export interface UpdateStudentPayload {
  name?: string;
  dateOfBirth?: string;
  gender?: StudentGender;
  classId?: string;
  rollNumber?: number;
  address?: string;
  admissionDate?: string;
  status?: StudentStatus;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedStudentsResponse {
  items: StudentItem[];
  pagination: PaginationMeta;
}
