import { Db, MongoClient } from "mongodb";

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectDB(): Promise<Db> {
  if (db) {
    return db;
  }

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME;

  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not defined.");
  }

  if (!dbName) {
    throw new Error("DB_NAME environment variable is not defined.");
  }

  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db(dbName);
    await db.command({ ping: 1 });

    console.log(`Connected to MongoDB database: ${dbName}`);
    return db;
  } catch (error: unknown) {
    if (client) {
      await client.close().catch(() => undefined);
    }
    client = null;
    db = null;

    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`MongoDB connection failed: ${message}`);
  }
}

export function getDB(): Db {
  if (!db) {
    throw new Error("Database not connected. Call connectDB() before calling getDB().");
  }

  return db;
}
