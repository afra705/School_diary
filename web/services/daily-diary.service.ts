import { apiRequest } from "@/lib/api-client";
import type { SchoolClassItem } from "@/types/class.types";
import type {
  CreateDailyDiaryPayload,
  DailyDiaryItem,
  DailyDiaryQueryFilters,
  LinkedChildSummary,
  UpdateDailyDiaryPayload,
} from "@/types/daily-diary.types";

interface DiaryListResponse {
  success: boolean;
  data: DailyDiaryItem[];
}

interface DiarySingleResponse {
  success: boolean;
  message?: string;
  data: DailyDiaryItem;
}

interface ClassListResponse {
  success: boolean;
  data: SchoolClassItem[];
}

interface LinkedChildrenResponse {
  success: boolean;
  data: LinkedChildSummary[];
}

export async function fetchDailyDiaries(
  filters: DailyDiaryQueryFilters = {}
): Promise<DailyDiaryItem[]> {
  const params = new URLSearchParams();
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.date) params.set("date", filters.date);
  if (filters.teacherId) params.set("teacherId", filters.teacherId);
  if (filters.studentId) params.set("studentId", filters.studentId);

  const query = params.toString();
  const path = query ? `/api/v1/daily-diaries?${query}` : "/api/v1/daily-diaries";
  const res = await apiRequest<DiaryListResponse>(path);
  return res.data;
}

export async function createDailyDiaryRecord(
  payload: CreateDailyDiaryPayload
): Promise<DailyDiaryItem> {
  const res = await apiRequest<DiarySingleResponse>("/api/v1/daily-diaries", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateDailyDiaryRecord(
  id: string,
  payload: UpdateDailyDiaryPayload
): Promise<DailyDiaryItem> {
  const res = await apiRequest<DiarySingleResponse>(
    `/api/v1/daily-diaries/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function deleteDailyDiaryRecord(id: string): Promise<void> {
  await apiRequest<{ success: boolean; message: string }>(
    `/api/v1/daily-diaries/${id}`,
    {
      method: "DELETE",
    }
  );
}

export async function fetchMyTeacherClasses(): Promise<SchoolClassItem[]> {
  const res = await apiRequest<ClassListResponse>("/api/v1/classes/my-classes");
  return res.data;
}

export async function fetchMyLinkedChildren(): Promise<LinkedChildSummary[]> {
  const res = await apiRequest<LinkedChildrenResponse>(
    "/api/v1/parent-students/my-children"
  );
  return res.data;
}
