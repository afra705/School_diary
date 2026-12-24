import { ObjectId } from "mongodb";

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

export function parseObjectId(id: string, fieldName: string): ObjectId {
  if (!ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${fieldName} format.`, 400);
  }

  return new ObjectId(id);
}
