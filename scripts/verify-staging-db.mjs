// STRICTLY READ-ONLY verification script for shared dev Supabase PostgreSQL.
// Reads .env.staging.local, NEVER prints passwords or full connection strings,
// and executes ONLY SELECT queries (zero DDL, zero writes, zero role changes).
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

const envFile = path.resolve('.env.staging.local');
if (!fs.existsSync(envFile)) {
  console.error('[verify-staging] ERROR: .env.staging.local not found.');
  process.exit(1);
}

const envVars = {};
for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq === -1) continue;
  const rawVal = trimmed.slice(eq + 1).trim();
  envVars[trimmed.slice(0, eq).trim()] = rawVal.replace(/^(['"])(.*)\1$/, '$2');
}

function summarizeTarget(label, rawUrl) {
  if (!rawUrl || rawUrl.includes('<PASTE-') || rawUrl.includes('[YOUR-DATABASE-PASSWORD]')) {
    throw new Error(`${label} still contains placeholder values. Update .env.staging.local first.`);
  }
  const parsed = new URL(rawUrl);
  return {
    label,
    host: parsed.hostname,
    port: parsed.port || '5432',
    database: parsed.pathname.replace(/^\//, ''),
    username: parsed.username,
    sslmode: parsed.searchParams.get('sslmode') ?? '(missing)',
    sslaccept: parsed.searchParams.get('sslaccept') ?? '(default)',
    sslcert: parsed.searchParams.get('sslcert') ?? '(none)',
    pgbouncer: parsed.searchParams.get('pgbouncer') ?? 'false',
    connectionLimit: parsed.searchParams.get('connection_limit') ?? '(default)',
  };
}

async function inspectUrl(label, rawUrl) {
  const meta = summarizeTarget(label, rawUrl);
  console.log(`\n[verify-staging] Testing ${label}:`, meta);

  const client = new PrismaClient({ datasources: { db: { url: rawUrl } } });
  try {
    const [identity] = await client.$queryRaw`
      SELECT current_database() AS db,
             current_user AS usr,
             version() AS ver
    `;
    const tlsRows = await client.$queryRaw`
      SELECT ssl, version AS tls_version, cipher
      FROM pg_stat_ssl
      WHERE pid = pg_backend_pid()
    `;
    const vecAvail = await client.$queryRaw`
      SELECT name, default_version, installed_version
      FROM pg_available_extensions
      WHERE name = 'vector'
    `;
    const tableRows = await client.$queryRaw`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;
    const hasMigrations = tableRows.some((r) => r.table_name === '_prisma_migrations');
    let appliedMigrations = [];
    if (hasMigrations) {
      appliedMigrations = await client.$queryRaw`
        SELECT migration_name, finished_at
        FROM public._prisma_migrations
        ORDER BY started_at
      `;
    }

    console.log(`[verify-staging] ${label} identity:`, identity);
    console.log(`[verify-staging] ${label} TLS:`, tlsRows[0] ?? 'unknown');
    console.log(`[verify-staging] ${label} pgvector:`, vecAvail[0] ?? 'NOT AVAILABLE');
    console.log(`[verify-staging] ${label} public base tables (${tableRows.length}):`, tableRows.map((t) => t.table_name));
    console.log(`[verify-staging] ${label} _prisma_migrations:`, hasMigrations ? appliedMigrations : 'not initialized yet');
  } finally {
    await client.$disconnect();
  }
}

try {
  await inspectUrl('DIRECT_URL (Session Pooler / Migrations)', envVars.DIRECT_URL);
  await inspectUrl('DATABASE_URL (Transaction Pooler / Runtime)', envVars.DATABASE_URL);
  console.log('\n[verify-staging] READ-ONLY CHECK COMPLETE: PASS');
} catch (err) {
  console.error('\n[verify-staging] CHECK FAILED:', err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
