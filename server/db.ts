import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool, types } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

types.setTypeParser(1114, (val) => (val === null ? null : new Date(`${val}Z`)));
types.setTypeParser(1184, (val) => (val === null ? null : new Date(val)));

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.on("connect", (client) => {
  client.query("SET TIME ZONE 'UTC'").catch(() => {});
});

export const db = drizzle(pool, { schema });
