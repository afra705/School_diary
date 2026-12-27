import { apiRequest } from "@/lib/api-client";
import type {
  CreateHomeworkPayload,
  HomeworkItem,
  HomeworkQueryFilters,
  HomeworkStatus,
  PaginatedHomeworkResponse,
  UpdateHomeworkPayload,
} from "@/types/homework.types";

interface HomeworkListApiResponse {
  success: boolean;
  data: HomeworkItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface HomeworkSingleApiResponse {
  success: boolean;
  message?: string;
  data: HomeworkItem;
}

function buildQuery(filters: HomeworkQueryFilters): string {
  const params = new URLSearchParams();
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.teacherId) params.set("teacherId", filters.teacherId);
  if (filters.subject) params.set("subject", filters.subject);
  if (filters.date) params.set("date", filters.date);
  if (filters.status) params.set("status", filters.status);
  if (filters.search) params.set("search", filters.search);
  if (filters.studentId) params.set("studentId", filters.studentId);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  return params.toString();
}

export async function fetchHomeworks(
  filters: HomeworkQueryFilters = {}
): Promise<PaginatedHomeworkResponse> {
  const qs = buildQuery(filters);
  const path = qs ? `/api/v1/homeworks?${qs}` : "/api/v1/homeworks";
  const res = await apiRequest<HomeworkListApiResponse>(path);
  return {
    items: res.data,
    pagination: res.pagination,
  };
}

export async function createHomeworkRecord(
  payload: CreateHomeworkPayload
): Promise<HomeworkItem> {
  const res = await apiRequest<HomeworkSingleApiResponse>("/api/v1/homeworks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateHomeworkRecord(
  id: string,
  payload: UpdateHomeworkPayload
): Promise<HomeworkItem> {
  const res = await apiRequest<HomeworkSingleApiResponse>(
    `/api/v1/homeworks/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function updateHomeworkStatusRecord(
  id: string,
  status: HomeworkStatus
): Promise<HomeworkItem> {
  const res = await apiRequest<HomeworkSingleApiResponse>(
    `/api/v1/homeworks/${id}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
  return res.data;
}

export async function deleteHomeworkRecord(id: string): Promise<void> {
  await apiRequest<{ success: boolean; message: string }>(
    `/api/v1/homeworks/${id}`,
    {
      method: "DELETE",
    }
  );
}
