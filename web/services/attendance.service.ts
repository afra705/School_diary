import { apiRequest } from "@/lib/api-client";
import type {
  AttendanceQueryFilters,
  AttendanceRecordItem,
  AttendanceSummaryData,
  PaginatedAttendanceResponse,
  SubmitClassAttendancePayload,
  UpdateAttendancePayload,
} from "@/types/attendance.types";
import type { StudentItem } from "@/types/student.types";

interface AttendanceListApiResponse {
  success: boolean;
  data: AttendanceRecordItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface AttendanceSubmitApiResponse {
  success: boolean;
  message?: string;
  data: AttendanceRecordItem[];
}

interface AttendanceSingleApiResponse {
  success: boolean;
  message?: string;
  data: AttendanceRecordItem;
}

interface AttendanceSummaryApiResponse {
  success: boolean;
  data: AttendanceSummaryData;
}

interface ClassStudentsApiResponse {
  success: boolean;
  data: StudentItem[];
}

function buildFilterQuery(filters: AttendanceQueryFilters): string {
  const params = new URLSearchParams();
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.studentId) params.set("studentId", filters.studentId);
  if (filters.teacherId) params.set("teacherId", filters.teacherId);
  if (filters.date) params.set("date", filters.date);
  if (filters.startDate) params.set("startDate", filters.startDate);
  if (filters.endDate) params.set("endDate", filters.endDate);
  if (filters.status) params.set("status", filters.status);
  if (filters.search) params.set("search", filters.search);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.limit) params.set("limit", String(filters.limit));
  return params.toString();
}

export async function fetchAttendanceRecords(
  filters: AttendanceQueryFilters = {}
): Promise<PaginatedAttendanceResponse> {
  const qs = buildFilterQuery(filters);
  const path = qs ? `/api/v1/attendance?${qs}` : "/api/v1/attendance";
  const res = await apiRequest<AttendanceListApiResponse>(path);
  return {
    items: res.data,
    pagination: res.pagination,
  };
}

export async function fetchAttendanceSummary(
  filters: AttendanceQueryFilters = {}
): Promise<AttendanceSummaryData> {
  const qs = buildFilterQuery(filters);
  const path = qs
    ? `/api/v1/attendance/summary?${qs}`
    : "/api/v1/attendance/summary";
  const res = await apiRequest<AttendanceSummaryApiResponse>(path);
  return res.data;
}

export async function submitClassAttendanceRecords(
  payload: SubmitClassAttendancePayload
): Promise<AttendanceRecordItem[]> {
  const res = await apiRequest<AttendanceSubmitApiResponse>(
    "/api/v1/attendance",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function updateAttendanceRecord(
  id: string,
  payload: UpdateAttendancePayload
): Promise<AttendanceRecordItem> {
  const res = await apiRequest<AttendanceSingleApiResponse>(
    `/api/v1/attendance/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function fetchStudentsByClass(
  classId: string
): Promise<StudentItem[]> {
  const res = await apiRequest<ClassStudentsApiResponse>(
    `/api/v1/students/class/${classId}`
  );
  return res.data;
}
