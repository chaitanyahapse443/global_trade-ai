# Domain Schema Proposal Template (Member 2 & Member 3)

Use this template in a pull request before adding or changing tables in `prisma/schema.prisma`.

## 1. Proposal Metadata
- **Owner:** Member 2 / Member 3
- **Domain / Feature:** e.g., RFQs, Quotations, AI Embeddings
- **Target Phase:** e.g., Phase 2
- **Related ADR / Ticket:**

## 2. Proposed Models & Columns
| Model (Table) | Key Columns & Types | Primary Key | Foreign Keys (Core IDs) |
| --- | --- | --- | --- |
| e.g., `Rfq` (`rfqs`) | `buyer_organization_id uuid`, `status enum`, `target_currency char(3)` | `id uuid` | `organizations.id`, `users.id`, `currencies.code` |

## 3. Tenant Isolation & Access Control
- Which column(s) enforce organization ownership or multi-party participation? (e.g., `buyer_organization_id` + `rfq_invited_suppliers.supplier_organization_id`)
- Which permission codes (`<module>:<action>`) govern read, create, update, archive?
- What negative cross-tenant tests are required?

## 4. Constraints, Precision & Archival
- Monetary/quantity columns: exact `Decimal` precision + ISO `currency_code` / `unit_of_measure_code`.
- Required `UNIQUE` constraints, composite tenant indexes, and SQL `CHECK` constraints.
- Deletion policy: `archived_at` / `deleted_at` vs `onDelete: Restrict` (never cascade-delete audit/financial records).

## 5. Vector Columns (Member 2 only)
- Embedding model name & version:
- Exact vector dimension `N`:
- Distance metric (`cosine`, `l2`, `inner_product`) and index type (`hnsw` / `ivfflat`):

## 6. Migration & Rollback Plan
- Is the migration additive / backward compatible?
- Can it run against an existing shared DB without locking or losing data?
- Exact rollback SQL or forward-fix strategy:
