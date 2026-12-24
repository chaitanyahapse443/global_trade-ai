-- =============================================================================
-- NBK GlobalTrade.ai — Explicit Local Development Database Initialization
-- Mounted into /docker-entrypoint-initdb.d/ on first volume initialization.
--
-- IMPORTANT:
-- 1. This script runs ONLY when the PostgreSQL data volume is empty.
-- 2. The pgvector extension is enabled via a VERSIONED Prisma migration
--    (not only here) so shared/managed environments (e.g. Supabase) stay in sync.
-- 3. Do NOT place demo data or destructive statements in this file.
-- =============================================================================

-- Ensure pgcrypto is available for cryptographic helpers if needed.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Set UTC as default database timezone for consistent timestamp handling.
ALTER DATABASE CURRENT SET timezone TO 'UTC';
