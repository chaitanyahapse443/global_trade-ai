# ADR-0003: Deferred Infrastructure Components

- **Status:** Accepted
- **Date:** 2026-12-24
- **Owner:** Member 1

## Context

The initial platform vision mentioned MongoDB, Redis, Elasticsearch/OpenSearch, RabbitMQ/Kafka, Kubernetes, and Terraform. Introducing all of them in Phase 1 would slow a 4-member team, consume significant local RAM/disk, and introduce premature operational complexity.

## Decision

Defer these components until concrete, measured requirements justify them:

| Component | Phase 1 Alternative | Trigger to Introduce |
| --- | --- | --- |
| **MongoDB** | PostgreSQL JSONB columns | Truly unstructured high-volume telemetry that strains relational storage. |
| **Redis** | In-process/DB rate limits & sessions | Multi-instance API horizontal scaling requiring shared cache, distributed locks, or BullMQ queues. |
| **Elasticsearch / OpenSearch** | PostgreSQL indexes + `pgvector` + trigram/FTS | Catalog exceeds ~500k–1M SKUs or requires complex multi-facet typo-tolerant ranking beyond Postgres FTS/pgvector. |
| **RabbitMQ / Kafka** | Transactional DB outbox table + async HTTP | High-throughput event streaming, fan-out across 4+ independent services, or strict replay pipelines. |
| **Kubernetes** | Docker Compose (local) + managed PaaS/container host | Multi-region HA, autoscaling across many microservices, dedicated SRE ownership. |
| **Terraform** | Documented environment config + Docker Compose | Repeatable multi-environment cloud provisioning once production cloud provider is approved. |

## Consequences

- **Positive:** Local dev stack runs smoothly on a single Windows Core i5 laptop with zero paid subscriptions.
- **Negative:** Engineers must avoid coupling business logic to single-instance memory so Redis/queues can be slotted in cleanly later.
