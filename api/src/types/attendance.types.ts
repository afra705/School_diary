import { ObjectId } from "mongodb";

export const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "late",
  "excused",
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export interface AttendanceRecord {
  _id?: ObjectId;
  studentId: ObjectId;
  classId: ObjectId;
  attendanceDate: string;
  status: AttendanceStatus;
  remarks?: string;
  recordedBy: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttendanceEntryInput {
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface SubmitClassAttendanceInput {
  classId: string;
  attendanceDate: string;
  entries: AttendanceEntryInput[];
}

export interface UpdateAttendanceInput {
  status?: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceFilters {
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

export interface AttendanceResponse {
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
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedAttendanceResult {
  items: AttendanceResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MonthlyAttendanceItem {
  month: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  percentage: number;
}

export interface AttendanceSummaryResult {
  total: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  attendancePercentage: number;
  monthlyBreakdown: MonthlyAttendanceItem[];
}
