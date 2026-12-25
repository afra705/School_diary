export const LEAVE_STATUSES = ["pending", "approved", "rejected"] as const;

export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export interface LeaveApplicationItem {
  id: string;
  studentId: string;
  admissionId: string;
  studentName: string;
  rollNumber: number;
  classId: string;
  className: string;
  classSection: string;
  applicantId: string;
  applicantName: string;
  applicantRole: "student" | "parent";
  startDate: string;
  endDate: string;
  reason: string;
  description?: string;
  supportingDocumentUrl?: string;
  status: LeaveStatus;
  reviewedBy?: string;
  reviewerName?: string;
  reviewNote?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubmitLeavePayload {
  studentId?: string;
  startDate: string;
  endDate: string;
  reason: string;
  description?: string;
  supportingDocumentUrl?: string;
}

export interface UpdateLeavePayload {
  startDate?: string;
  endDate?: string;
  reason?: string;
  description?: string;
}

export interface ReviewLeavePayload {
  status: "approved" | "rejected";
  reviewNote?: string;
}

export interface LeaveQueryFilters {
  classId?: string;
  studentId?: string;
  date?: string;
  status?: LeaveStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedLeaveResponse {
  items: LeaveApplicationItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface LeaveSummaryData {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}
