export type StudentGender = "male" | "female" | "other";
export type StudentStatus = "pending" | "active" | "inactive";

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

export interface PendingStudentItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  status: StudentStatus;
  registeredAt: string;
  hasAssignment: boolean;
  studentId?: string;
  classId?: string;
  className?: string;
  classSection?: string;
  academicYear?: string;
  rollNumber?: number;
}

export interface PaginatedPendingStudentsResponse {
  items: PendingStudentItem[];
  pagination: PaginationMeta;
}

export interface AssignStudentAcademicPayload {
  studentId: string;
  classId: string;
  rollNumber: number;
  parentId?: string;
  relation?: "Father" | "Mother" | "Guardian";
}

export interface StudentMeData {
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
  approvedAt?: string;
}
