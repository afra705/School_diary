export const HOMEWORK_STATUSES = ["published", "archived"] as const;

export type HomeworkStatus = (typeof HOMEWORK_STATUSES)[number];

export interface HomeworkItem {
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
  createdAt: string;
  updatedAt: string;
}

export interface CreateHomeworkPayload {
  title: string;
  description: string;
  subject: string;
  classId: string;
  teacherId?: string;
  assignedDate: string;
  dueDate: string;
  status?: HomeworkStatus;
}

export interface UpdateHomeworkPayload {
  title?: string;
  description?: string;
  subject?: string;
  classId?: string;
  assignedDate?: string;
  dueDate?: string;
  status?: HomeworkStatus;
}

export interface HomeworkQueryFilters {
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

export interface PaginatedHomeworkResponse {
  items: HomeworkItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
