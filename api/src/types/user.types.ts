import { ObjectId } from "mongodb";
import { UserRole } from "../constants/roles";

export type { UserRole };

export type UserStatus = "pending" | "active" | "inactive" | "suspended";

export interface User {
  _id?: ObjectId;
  name: string;
  email: string;
  role: UserRole;
  image?: string;
  phone?: string;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
}
