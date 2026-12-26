import { apiRequest } from "@/lib/api-client";
import type {
  AssignStudentAcademicPayload,
  CreateStudentPayload,
  PaginatedPendingStudentsResponse,
  PaginatedStudentsResponse,
  PaginationMeta,
  PendingStudentItem,
  StudentItem,
  StudentMeData,
  StudentStatus,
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

export async function fetchPendingStudents(
  page = 1,
  limit = 10,
  search?: string
): Promise<PaginatedPendingStudentsResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search && search.trim() !== "") {
    params.set("search", search.trim());
  }
  const res = await apiRequest<{
    success: boolean;
    data: PendingStudentItem[];
    pagination: PaginationMeta;
  }>(`/api/v1/students/pending?${params.toString()}`);
  return {
    items: res.data,
    pagination: res.pagination,
  };
}

export async function assignStudentAcademicRecord(
  id: string,
  payload: AssignStudentAcademicPayload
): Promise<PendingStudentItem> {
  const res = await apiRequest<{
    success: boolean;
    data: PendingStudentItem;
  }>(`/api/v1/students/${id}/assignment`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function approveStudentRecord(id: string): Promise<StudentItem> {
  const res = await apiRequest<StudentSingleApiResponse>(
    `/api/v1/students/${id}/approve`,
    {
      method: "PATCH",
    }
  );
  return res.data;
}

export async function updateStudentStatusRecord(
  id: string,
  status: StudentStatus
): Promise<void> {
  await apiRequest<{ success: boolean }>(`/api/v1/students/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function fetchStudentMe(): Promise<StudentMeData> {
  const res = await apiRequest<{ success: boolean; data: StudentMeData }>(
    "/api/v1/students/me"
  );
  return res.data;
}
