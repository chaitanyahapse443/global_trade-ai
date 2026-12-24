// Checks PostgreSQL connectivity, pgvector extension, and migration table count.
// Usage: node scripts/db-check.mjs
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

try {
  const ping = await prisma.$queryRaw`SELECT current_database() AS db, current_user AS usr, version() AS ver`;
  const vector = await prisma.$queryRaw`SELECT extname, extversion FROM pg_extension WHERE extname = 'vector'`;
  const tables = await prisma.$queryRaw`
    SELECT COUNT(*)::int AS table_count
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  `;

  console.log('[db-check] Connection:', ping[0]);
  console.log('[db-check] pgvector:', vector.length > 0 ? vector[0] : 'NOT INSTALLED');
  console.log('[db-check] Public base tables:', tables[0].table_count);

  if (vector.length === 0) {
    process.exitCode = 1;
  }
} catch (error) {
  console.error('[db-check] FAILED:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
