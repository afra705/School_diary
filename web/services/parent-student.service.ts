import { apiRequest } from "@/lib/api-client";
import type { UserRole } from "@/constants/roles";

export interface DirectoryUserItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: string;
}

export interface LinkedParentItem {
  relationshipId: string;
  relation: "Father" | "Mother" | "Guardian";
  parent: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
  };
  createdAt: string;
  updatedAt: string;
}

export async function fetchUsersByRole(
  role: UserRole
): Promise<DirectoryUserItem[]> {
  const res = await apiRequest<{ success: boolean; data: DirectoryUserItem[] }>(
    `/api/v1/users?role=${role}`
  );
  return res.data;
}

export async function fetchParentsByStudent(
  studentUserId: string
): Promise<LinkedParentItem[]> {
  const res = await apiRequest<{ success: boolean; data: LinkedParentItem[] }>(
    `/api/v1/parent-students/student/${studentUserId}/parents`
  );
  return res.data;
}

export async function linkParentStudentRecord(payload: {
  parentId: string;
  studentId: string;
  relation: "Father" | "Mother" | "Guardian";
}): Promise<void> {
  await apiRequest<{ success: boolean }>("/api/v1/parent-students", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function unlinkParentStudentRecord(
  relationshipId: string
): Promise<void> {
  await apiRequest<{ success: boolean }>(
    `/api/v1/parent-students/${relationshipId}`,
    {
      method: "DELETE",
    }
  );
}
