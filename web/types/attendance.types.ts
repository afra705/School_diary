export const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "late",
  "excused",
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export interface AttendanceRecordItem {
  id: string;
  studentId: string;
  admissionId: string;
  studentName: string;
  rollNumber: number;
  classId: string;
  className: string;
  classSection: string;
  academicYear: string;
  attendanceDate: string;
  status: AttendanceStatus;
  remarks?: string;
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceEntryPayload {
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface SubmitClassAttendancePayload {
  classId: string;
  attendanceDate: string;
  entries: AttendanceEntryPayload[];
}

export interface UpdateAttendancePayload {
  status?: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceQueryFilters {
  classId?: string;
  studentId?: string;
  teacherId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  status?: AttendanceStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedAttendanceResponse {
  items: AttendanceRecordItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MonthlyAttendanceBreakdown {
  month: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  percentage: number;
}

export interface AttendanceSummaryData {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendancePercentage: number;
  monthlyBreakdown: MonthlyAttendanceBreakdown[];
}
