import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool, types } = pg;

if (!process.env.DATABASE_URL) {
  console.warn("[db] DATABASE_URL not set — running without database");
}

types.setTypeParser(1114, (val) => (val === null ? null : new Date(`${val}Z`)));
types.setTypeParser(1184, (val) => (val === null ? null : new Date(val)));

const ssl = process.env.DATABASE_URL?.includes("sslmode=") || process.env.NODE_ENV === "production"
  ? { rejectUnauthorized: false }
  : false;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ...(ssl ? { ssl } : {}),
});

pool.on("connect", (client) => {
  client.query("SET TIME ZONE 'UTC'").catch(() => {});
});

export const db = drizzle(pool, { schema });
