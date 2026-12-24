import { apiRequest } from "@/lib/api-client";
import type {
  CreateStudentPayload,
  PaginatedStudentsResponse,
  PaginationMeta,
  StudentItem,
  UpdateStudentPayload,
} from "@/types/student.types";

interface StudentListApiResponse {
  success: boolean;
  data: StudentItem[];
  pagination: PaginationMeta;
}

interface StudentSingleApiResponse {
  success: boolean;
  message?: string;
  data: StudentItem;
}

export async function fetchStudents(
  page = 1,
  limit = 10
): Promise<PaginatedStudentsResponse> {
  const res = await apiRequest<StudentListApiResponse>(
    `/api/v1/students?page=${page}&limit=${limit}`
  );
  return {
    items: res.data,
    pagination: res.pagination,
  };
}

export async function createStudentRecord(
  payload: CreateStudentPayload
): Promise<StudentItem> {
  const res = await apiRequest<StudentSingleApiResponse>("/api/v1/students", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateStudentRecord(
  id: string,
  payload: UpdateStudentPayload
): Promise<StudentItem> {
  const res = await apiRequest<StudentSingleApiResponse>(
    `/api/v1/students/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function deactivateStudentRecord(
  id: string
): Promise<StudentItem> {
  const res = await apiRequest<StudentSingleApiResponse>(
    `/api/v1/students/${id}`,
    {
      method: "DELETE",
    }
  );
  return res.data;
}
