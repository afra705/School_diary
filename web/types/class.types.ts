export type ClassStatus = "active" | "inactive";

export interface SchoolClassItem {
  id: string;
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: string;
  status: ClassStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClassPayload {
  name: string;
  section: string;
  academicYear: string;
  classTeacherId?: string;
  status?: ClassStatus;
}

export interface UpdateClassPayload {
  name?: string;
  section?: string;
  academicYear?: string;
  classTeacherId?: string | null;
  status?: ClassStatus;
}
