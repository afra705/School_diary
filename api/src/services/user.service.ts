import { Collection } from "mongodb";
import { getDB } from "../config/db";
import { User } from "../types/user.types";

const USERS_COLLECTION = "user";

export function getUsersCollection(): Collection<User> {
  return getDB().collection<User>(USERS_COLLECTION);
}
