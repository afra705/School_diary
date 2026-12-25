import { ObjectId } from "mongodb";

export const DIARY_STATUSES = ["active", "deleted"] as const;

export type DiaryStatus = (typeof DIARY_STATUSES)[number];

export interface DailyDiary {
  _id?: ObjectId;
  classId: ObjectId;
  diaryDate: string;
  title: string;
  description: string;
  createdBy: ObjectId;
  status: DiaryStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateDailyDiaryInput {
  classId: string;
  diaryDate: string;
  title: string;
  description: string;
}

export interface UpdateDailyDiaryInput {
  classId?: string;
  diaryDate?: string;
  title?: string;
  description?: string;
}

export interface DailyDiaryFilters {
  classId?: string;
  date?: string;
  teacherId?: string;
  studentId?: string;
}

export interface DailyDiaryResponse {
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
  status: DiaryStatus;
  createdAt: Date;
  updatedAt: Date;
}
