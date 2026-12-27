import { ObjectId } from "mongodb";

export const HOMEWORK_STATUSES = ["published", "archived"] as const;

export type HomeworkStatus = (typeof HOMEWORK_STATUSES)[number];

export interface Homework {
  _id?: ObjectId;
  title: string;
  description: string;
  subject: string;
  classId: ObjectId;
  teacherId: ObjectId;
  assignedDate: string;
  dueDate: string;
  attachments?: string[];
  status: HomeworkStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateHomeworkInput {
  title: string;
  description: string;
  subject: string;
  classId: string;
  teacherId?: string;
  assignedDate: string;
  dueDate: string;
  attachments?: string[];
  status?: HomeworkStatus;
}

export interface UpdateHomeworkInput {
  title?: string;
  description?: string;
  subject?: string;
  classId?: string;
  assignedDate?: string;
  dueDate?: string;
  attachments?: string[];
  status?: HomeworkStatus;
}

export interface HomeworkFilters {
  classId?: string;
  teacherId?: string;
  subject?: string;
  date?: string;
  status?: HomeworkStatus;
  search?: string;
  studentId?: string;
  page?: number;
  limit?: number;
}

export interface HomeworkResponse {
  id: string;
  title: string;
  description: string;
  subject: string;
  classId: string;
  className: string;
  classSection: string;
  academicYear: string;
  teacherId: string;
  teacherName: string;
  assignedDate: string;
  dueDate: string;
  attachments?: string[];
  status: HomeworkStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedHomeworkResult {
  items: HomeworkResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
