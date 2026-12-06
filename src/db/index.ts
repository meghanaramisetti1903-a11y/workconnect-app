import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function createSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  return neon(url);
}

let _sql: ReturnType<typeof createSql> | null = null;
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getSql() {
  if (!_sql) {
    _sql = createSql();
  }
  return _sql;
}

export function getDb() {
  if (!_db) {
    _db = drizzle(getSql(), { schema });
  }
  return _db;
}
