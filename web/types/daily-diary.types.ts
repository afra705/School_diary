export interface DailyDiaryItem {
  id: string;
  classId: string;
  className: string;
  classSection: string;
  academicYear: string;
  diaryDate: string;
  title: string;
  description: string;
  createdBy: string;
  teacherName: string;
  status: "active" | "deleted";
  createdAt: string;
  updatedAt: string;
}

export interface CreateDailyDiaryPayload {
  classId: string;
  diaryDate: string;
  title: string;
  description: string;
}

export interface UpdateDailyDiaryPayload {
  classId?: string;
  diaryDate?: string;
  title?: string;
  description?: string;
}

export interface DailyDiaryQueryFilters {
  classId?: string;
  date?: string;
  teacherId?: string;
  studentId?: string;
}

export interface LinkedChildSummary {
  relationshipId: string;
  relation: "Father" | "Mother" | "Guardian";
  student: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
  };
}
