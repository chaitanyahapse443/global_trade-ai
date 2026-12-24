-- =============================================================================
-- NBK GlobalTrade.ai — Phase 2 Migration: Platform Role Assignments
-- Additive, non-destructive migration enabling global PLATFORM-scoped RBAC
-- (PLATFORM_ADMIN, PLATFORM_VERIFIER, PLATFORM_SUPPORT) separate from tenant
-- OrganizationMembership roles.
-- =============================================================================

CREATE TABLE "platform_role_assignments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "assigned_by_user_id" UUID,
    "assigned_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "platform_role_assignments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "platform_role_assignments_user_id_role_id_key"
    ON "platform_role_assignments"("user_id", "role_id");

CREATE INDEX "platform_role_assignments_user_id_revoked_at_idx"
    ON "platform_role_assignments"("user_id", "revoked_at");

CREATE INDEX "platform_role_assignments_role_id_idx"
    ON "platform_role_assignments"("role_id");

ALTER TABLE "platform_role_assignments"
    ADD CONSTRAINT "platform_role_assignments_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "platform_role_assignments"
    ADD CONSTRAINT "platform_role_assignments_role_id_fkey"
    FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "platform_role_assignments"
    ADD CONSTRAINT "platform_role_assignments_assigned_by_user_id_fkey"
    FOREIGN KEY ("assigned_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
