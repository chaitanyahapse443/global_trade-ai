-- =============================================================================
-- NBK GlobalTrade.ai — Migration 2: Enable pgvector & Domain CHECK Constraints
-- Owner: Member 1
--
-- Notes:
-- - Enables pgvector in a versioned migration (works on local Docker & managed
--   PostgreSQL providers such as Supabase).
-- - Does NOT create any vector(N) column yet; embedding dimension MUST be
--   coordinated with Member 2 before adding embedding columns.
-- - Adds PostgreSQL CHECK constraints that Prisma schema DSL cannot express.
-- =============================================================================

-- Enable pgvector extension for future semantic search & AI embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Ensure normalized lowercase emails on users & invitations
ALTER TABLE "users"
  ADD CONSTRAINT "chk_users_email_lowercase"
  CHECK ("email" = lower("email"));

ALTER TABLE "organization_invitations"
  ADD CONSTRAINT "chk_org_invitations_email_lowercase"
  CHECK ("email" = lower("email"));

-- Ensure non-negative login failure counter
ALTER TABLE "users"
  ADD CONSTRAINT "chk_users_failed_login_non_negative"
  CHECK ("failed_login_attempts" >= 0);

-- Ensure ISO code formats (uppercase ASCII)
ALTER TABLE "countries"
  ADD CONSTRAINT "chk_countries_code_upper"
  CHECK ("code" ~ '^[A-Z]{2}$' AND "alpha3_code" ~ '^[A-Z]{3}$');

ALTER TABLE "currencies"
  ADD CONSTRAINT "chk_currencies_code_upper"
  CHECK ("code" ~ '^[A-Z]{3}$' AND "minor_units" BETWEEN 0 AND 4);

-- Ensure valid product numeric bounds
ALTER TABLE "products"
  ADD CONSTRAINT "chk_products_moq_positive"
  CHECK ("moq_quantity" > 0);

ALTER TABLE "products"
  ADD CONSTRAINT "chk_products_price_range"
  CHECK (
    ("unit_price_min" IS NULL OR "unit_price_min" >= 0) AND
    ("unit_price_max" IS NULL OR "unit_price_max" >= 0) AND
    ("unit_price_min" IS NULL OR "unit_price_max" IS NULL OR "unit_price_min" <= "unit_price_max")
  );

ALTER TABLE "products"
  ADD CONSTRAINT "chk_products_lead_time_range"
  CHECK (
    ("lead_time_min_days" IS NULL OR "lead_time_min_days" >= 0) AND
    ("lead_time_max_days" IS NULL OR "lead_time_max_days" >= 0) AND
    ("lead_time_min_days" IS NULL OR "lead_time_max_days" IS NULL OR "lead_time_min_days" <= "lead_time_max_days")
  );

ALTER TABLE "products"
  ADD CONSTRAINT "chk_products_capacity_positive"
  CHECK ("production_capacity_qty" IS NULL OR "production_capacity_qty" >= 0);

ALTER TABLE "products"
  ADD CONSTRAINT "chk_products_hs_confidence_bounds"
  CHECK ("hs_code_confidence" IS NULL OR ("hs_code_confidence" >= 0 AND "hs_code_confidence" <= 1));

-- Ensure valid HS code candidate confidence bounds (0.0000 - 1.0000)
ALTER TABLE "product_hs_code_candidates"
  ADD CONSTRAINT "chk_hs_candidates_confidence_bounds"
  CHECK ("confidence" IS NULL OR ("confidence" >= 0 AND "confidence" <= 1));

-- Ensure valid pricing tier quantities and prices
ALTER TABLE "product_pricing_tiers"
  ADD CONSTRAINT "chk_pricing_tiers_qty_price"
  CHECK (
    "min_quantity" > 0 AND
    ("max_quantity" IS NULL OR "max_quantity" >= "min_quantity") AND
    "unit_price" >= 0
  );

-- Ensure positive packaging quantities and non-negative weights/dimensions
ALTER TABLE "product_packaging"
  ADD CONSTRAINT "chk_packaging_measurements"
  CHECK (
    "units_per_package" > 0 AND
    ("net_weight_kg" IS NULL OR "net_weight_kg" >= 0) AND
    ("gross_weight_kg" IS NULL OR "gross_weight_kg" >= 0) AND
    ("net_weight_kg" IS NULL OR "gross_weight_kg" IS NULL OR "gross_weight_kg" >= "net_weight_kg") AND
    ("length_cm" IS NULL OR "length_cm" >= 0) AND
    ("width_cm" IS NULL OR "width_cm" >= 0) AND
    ("height_cm" IS NULL OR "height_cm" >= 0) AND
    ("volume_cbm" IS NULL OR "volume_cbm" >= 0)
  );

-- Ensure non-negative file size
ALTER TABLE "file_assets"
  ADD CONSTRAINT "chk_file_assets_size_non_negative"
  CHECK ("size_bytes" >= 0);

-- Ensure bank account last4 only holds digits when provided (never full account numbers)
ALTER TABLE "bank_verification_references"
  ADD CONSTRAINT "chk_bank_refs_last4_digits"
  CHECK ("account_last4" IS NULL OR "account_last4" ~ '^[0-9]{4}$');

-- Ensure factory numeric metrics are non-negative when set
ALTER TABLE "factories"
  ADD CONSTRAINT "chk_factories_metrics"
  CHECK (
    ("area_sq_meters" IS NULL OR "area_sq_meters" >= 0) AND
    ("production_lines" IS NULL OR "production_lines" >= 0) AND
    ("workforce_count" IS NULL OR "workforce_count" >= 0)
  );

-- Ensure positive verification version
ALTER TABLE "business_verifications"
  ADD CONSTRAINT "chk_business_verifications_version_positive"
  CHECK ("version" >= 1);
