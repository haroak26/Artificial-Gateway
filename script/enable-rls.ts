import pg from "pg";
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const tables = [
  "users",
  "workspaces",
  "providers",
  "models",
  "api_keys",
  "usage_logs",
  "features",
  "conversations",
  "messages",
];

for (const table of tables) {
  await pool.query(`ALTER TABLE public."${table}" ENABLE ROW LEVEL SECURITY`);
  await pool.query(`
    CREATE POLICY "deny_all_${table}" ON public."${table}"
    FOR ALL
    USING (false)
    WITH CHECK (false)
  `);
  console.log(`✓ RLS enabled + deny-all policy on ${table}`);
}

await pool.end();
