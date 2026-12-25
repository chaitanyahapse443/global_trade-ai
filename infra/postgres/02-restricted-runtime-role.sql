-- =============================================================================
-- NBK GlobalTrade.ai — Restricted Runtime Database Role Template (Supabase / PG)
--
-- DO NOT run automatically! Review and execute manually using the database
-- owner/migrator role AFTER `prisma migrate deploy` completes.
--
-- Replace <STRONG_RANDOM_PASSWORD> with a generated secret stored ONLY in your
-- hosting provider's encrypted env dashboard (NEVER commit passwords!).
-- =============================================================================

CREATE ROLE nbk_app_runtime
  LOGIN
  NOBYPASSRLS
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  PASSWORD '<STRONG_RANDOM_PASSWORD>';

-- Grant connection & schema usage (NO CREATE / DDL!)
GRANT CONNECT ON DATABASE postgres TO nbk_app_runtime;
GRANT USAGE ON SCHEMA public TO nbk_app_runtime;

-- Application table privileges (least privilege: no TRUNCATE, no ALTER, no DROP)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO nbk_app_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO nbk_app_runtime;

-- Enforce append-only audit trail at the database privilege level
REVOKE UPDATE, DELETE, TRUNCATE ON TABLE public.audit_logs FROM nbk_app_runtime;

-- Prevent runtime role from mutating Prisma migration history
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public._prisma_migrations FROM nbk_app_runtime;

-- Default privileges for future additive migrations run by postgres/migrator role
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO nbk_app_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO nbk_app_runtime;

-- Note on Supabase Supavisor Pooler username format:
-- After creating role `nbk_app_runtime`, connect through Supabase's pooler using:
--   postgresql://nbk_app_runtime.pkjoislvtjnunjnkfvwl:<PASS>@<pooler-host>:6543/postgres?pgbouncer=true&connection_limit=10&sslmode=require&sslaccept=strict&sslcert=/app/infra/postgres/certs/prod-ca-2021.crt
-- Notice the `.<project-ref>` suffix is REQUIRED by Supavisor to route the role!
-- Official Supabase Root 2021 CA (public cert): infra/postgres/certs/prod-ca-2021.crt
--
-- Note: PostgreSQL Row-Level Security (RLS) policies are NOT yet enabled in
-- Phase 2 (scheduled for Phase 3; see docs/database/POSTGRESQL_RLS_PHASE3.md).
