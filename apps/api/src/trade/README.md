# `apps/api/src/trade` — Owner: Member 3

This directory is reserved for **Member 3's Trade Domain Modules** inside the modular NestJS API:

- RFQs and RFQ distribution
- Quotations and quotation comparison
- Orders and order lifecycle
- Trade documentation
- Legal & regulatory compliance
- Logistics, freight marketplace, shipment tracking, customs clearance
- Payment and trade finance business logic

## Phase 1 Status

Placeholder boundary only — **no trade business logic is implemented in Phase 1**.

## Integration Rules

1. Reference core entities (`Organization`, `User`, `Product`, `Country`, `Currency`, `UnitOfMeasure`, `FileAsset`) by their UUID/ISO identifiers.
2. Submit proposed Prisma schema additions using [`docs/database/SCHEMA_PROPOSAL_TEMPLATE.md`](../../../../docs/database/SCHEMA_PROPOSAL_TEMPLATE.md).
3. Coordinate all Prisma migrations through Member 1.
4. Enforce tenant ownership/participant checks on every trade record.
5. See [`TEAM_INTEGRATION_GUIDE.md`](../../../../TEAM_INTEGRATION_GUIDE.md) for permission conventions and shared fixtures.
