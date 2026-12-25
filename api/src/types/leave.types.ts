import { ObjectId } from "mongodb";

export const LEAVE_STATUSES = ["pending", "approved", "rejected"] as const;

export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export type LeaveApplicantRole = "student" | "parent";

export interface LeaveApplication {
  _id?: ObjectId;
  studentId: ObjectId;
  classId: ObjectId;
  applicantId: ObjectId;
  applicantRole: LeaveApplicantRole;
  startDate: string;
  endDate: string;
  reason: string;
  description?: string;
  supportingDocumentUrl?: string;
  status: LeaveStatus;
  reviewedBy?: ObjectId;
  reviewNote?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubmitLeaveInput {
  studentId?: string;
  startDate: string;
  endDate: string;
  reason: string;
  description?: string;
  supportingDocumentUrl?: string;
}

export interface UpdateLeaveInput {
  startDate?: string;
  endDate?: string;
  reason?: string;
  description?: string;
  supportingDocumentUrl?: string;
}

export interface ReviewLeaveInput {
  status: "approved" | "rejected";
  reviewNote?: string;
}

export interface LeaveFilters {
  classId?: string;
  studentId?: string;
  date?: string;
  status?: LeaveStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface LeaveApplicationResponse {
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
  applicantRole: LeaveApplicantRole;
  startDate: string;
  endDate: string;
  reason: string;
  description?: string;
  supportingDocumentUrl?: string;
  status: LeaveStatus;
  reviewedBy?: string;
  reviewerName?: string;
  reviewNote?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedLeaveResult {
  items: LeaveApplicationResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface LeaveSummaryResult {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}
