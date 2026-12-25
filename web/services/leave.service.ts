import { apiRequest } from "@/lib/api-client";
import type {
  LeaveApplicationItem,
  LeaveQueryFilters,
  LeaveSummaryData,
  PaginatedLeaveResponse,
  ReviewLeavePayload,
  SubmitLeavePayload,
  UpdateLeavePayload,
} from "@/types/leave.types";

interface LeaveListApiResponse {
  success: boolean;
  data: LeaveApplicationItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface LeaveSingleApiResponse {
  success: boolean;
  message?: string;
  data: LeaveApplicationItem;
}

interface LeaveSummaryApiResponse {
  success: boolean;
  data: LeaveSummaryData;
}

function buildQuery(filters: LeaveQueryFilters): string {
  const params = new URLSearchParams();
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.studentId) params.set("studentId", filters.studentId);
  if (filters.date) params.set("date", filters.date);
  if (filters.status) params.set("status", filters.status);
  if (filters.search) params.set("search", filters.search);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  return params.toString();
}

export async function fetchLeaveApplications(
  filters: LeaveQueryFilters = {}
): Promise<PaginatedLeaveResponse> {
  const qs = buildQuery(filters);
  const path = qs
    ? `/api/v1/leave-applications?${qs}`
    : "/api/v1/leave-applications";
  const res = await apiRequest<LeaveListApiResponse>(path);
  return {
    items: res.data,
    pagination: res.pagination,
  };
}

export async function fetchLeaveSummary(
  filters: LeaveQueryFilters = {}
): Promise<LeaveSummaryData> {
  const qs = buildQuery(filters);
  const path = qs
    ? `/api/v1/leave-applications/summary?${qs}`
    : "/api/v1/leave-applications/summary";
  const res = await apiRequest<LeaveSummaryApiResponse>(path);
  return res.data;
}

export async function submitLeaveApplicationRecord(
  payload: SubmitLeavePayload
): Promise<LeaveApplicationItem> {
  const res = await apiRequest<LeaveSingleApiResponse>(
    "/api/v1/leave-applications",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function updateLeaveApplicationRecord(
  id: string,
  payload: UpdateLeavePayload
): Promise<LeaveApplicationItem> {
  const res = await apiRequest<LeaveSingleApiResponse>(
    `/api/v1/leave-applications/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function cancelLeaveApplicationRecord(id: string): Promise<void> {
  await apiRequest<{ success: boolean; message: string }>(
    `/api/v1/leave-applications/${id}`,
    {
      method: "DELETE",
    }
  );
}

export async function reviewLeaveApplicationRecord(
  id: string,
  payload: ReviewLeavePayload
): Promise<LeaveApplicationItem> {
  const res = await apiRequest<LeaveSingleApiResponse>(
    `/api/v1/leave-applications/${id}/review`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}
