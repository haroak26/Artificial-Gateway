import pg from 'pg';
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const rls = await pool.query(`
  SELECT
    c.relname AS table_name,
    c.relrowsecurity AS rls_enabled
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relname NOT LIKE 'pg_%' AND c.relname NOT LIKE '_%'
  ORDER BY c.relname
`);

console.log('RLS Status:');
rls.rows.forEach(r => console.log('  ' + r.table_name + ': ' + (r.rls_enabled ? 'ENABLED' : 'DISABLED')));

const policies = await pool.query(`
  SELECT tablename, policyname, cmd
  FROM pg_policies
  WHERE schemaname = 'public'
  ORDER BY tablename, policyname
`);
console.log('\nPolicies:');
if (policies.rows.length === 0) console.log('  (none)');
policies.rows.forEach(p => console.log('  ' + p.tablename + ' -> ' + p.policyname + ' (' + p.cmd + ')'));

await pool.end();
