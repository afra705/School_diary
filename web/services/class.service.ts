import { apiRequest } from "@/lib/api-client";
import type {
  CreateClassPayload,
  SchoolClassItem,
  UpdateClassPayload,
} from "@/types/class.types";

interface ClassListResponse {
  success: boolean;
  data: SchoolClassItem[];
}

interface ClassSingleResponse {
  success: boolean;
  message?: string;
  data: SchoolClassItem;
}

interface ClassDeleteResponse {
  success: boolean;
  message: string;
}

export async function fetchClasses(): Promise<SchoolClassItem[]> {
  const res = await apiRequest<ClassListResponse>("/api/v1/classes");
  return res.data;
}

export async function createClassRecord(
  payload: CreateClassPayload
): Promise<SchoolClassItem> {
  const res = await apiRequest<ClassSingleResponse>("/api/v1/classes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateClassRecord(
  id: string,
  payload: UpdateClassPayload
): Promise<SchoolClassItem> {
  const res = await apiRequest<ClassSingleResponse>(`/api/v1/classes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteClassRecord(id: string): Promise<void> {
  await apiRequest<ClassDeleteResponse>(`/api/v1/classes/${id}`, {
    method: "DELETE",
  });
}
