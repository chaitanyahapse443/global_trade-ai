# PostgreSQL Row-Level Security (RLS) Requirements — Phase 3

- **Status:** Planned for Phase 3+ (application-level tenant isolation is active and negative-tested in Phase 2).
- **Owner:** Member 1

## Prerequisites

1. **Restricted runtime role:** Create a dedicated PostgreSQL runtime role (e.g., `nbk_app_runtime`) with `NOBYPASSRLS`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, and **no** DDL permissions. Keep `nbk_migrator` strictly for CI/CD `prisma migrate deploy`.
2. **Append-only audit protection:** Grant `INSERT, SELECT` ONLY (revoke `UPDATE, DELETE, TRUNCATE`) on `audit_logs` to `nbk_app_runtime`.
3. **Connection pooling safety (PgBouncer / Supabase transaction pooler):**
   - **NEVER** use session-level `SET app.current_organization_id = ...` — pooled connections are reused across tenants!
   - **ALWAYS** wrap tenant-scoped queries inside a transaction and use **`SET LOCAL`** (automatically cleared on `COMMIT` / `ROLLBACK`).

## Reference Policy Template

```sql
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "products" FORCE ROW LEVEL SECURITY;

-- Public catalog reads PUBLISHED products; private drafts require matching tenant context.
CREATE POLICY "products_tenant_isolation_select" ON "products"
  FOR SELECT
  USING (
    "status" = 'PUBLISHED'
    OR "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "products_tenant_isolation_write" ON "products"
  FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);
```

## Required Phase 3 Tests Before Claiming RLS Complete

- [ ] Querying private tenant rows without `SET LOCAL app.current_organization_id` returns **0 rows**.
- [ ] Setting Org A context and attempting `SELECT`/`UPDATE`/`DELETE` on Org B returns **0 rows / policy violation**.
- [ ] Connection pool reuse test: Transaction 1 sets Org A and commits; Transaction 2 runs immediately on the same backend PID without setting context and observes **no leftover Org A context**.
- [ ] Runtime role confirmed unable to `UPDATE`/`DELETE` `audit_logs` or execute `ALTER TABLE`.
