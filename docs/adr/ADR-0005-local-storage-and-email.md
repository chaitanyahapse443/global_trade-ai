# ADR-0005: S3-Compatible Object Storage (SeaweedFS) and Mailpit for Local Development

- **Status:** Accepted
- **Date:** 2026-12-24
- **Owner:** Member 1

## Context

Product media (images, videos, 3D models) and verification documents require S3-compatible object storage, while email verification and password reset flows require a safe local SMTP sink without sending real emails or subscribing to paid services.

## Decision

1. Use **SeaweedFS (`chrislusf/seaweedfs:3.85`)** in S3 mode for local development:
   - Apache-2.0 licensed, lightweight, active on Docker Hub (chosen after verifying that `minio/minio:RELEASE.2025-04-22T22-12-26Z` and the corresponding `quay.io` tag were unavailable anonymously during Phase 1 setup).
   - Exposes S3-compatible API on `127.0.0.1:9000` and filer UI on `127.0.0.1:9001` with path-style addressing (`S3_FORCE_PATH_STYLE=true`).
   - Verified end-to-end with AWS SigV4 round-trip testing (`PUT` bucket, `PUT` object, `GET` + SHA-256 verification, `DELETE` object, `404` post-delete check, and `403` unsigned request rejection).
   - Application code targets standard S3 APIs so staging/production can point to AWS S3, Cloudflare R2, Supabase Storage, or GCP S3-interop without code changes.
2. Use **Mailpit (`axllent/mailpit:v1.21.8`)** for local email testing (`SMTP: 127.0.0.1:1025`, `Web UI: 127.0.0.1:8025`).

## Consequences

- **Positive:** 100% free, reproducible, offline-friendly local dev after initial image pull.
- **Negative:** Production S3 bucket policies, virus scanning, and transactional email provider (SES/Resend/Postmark) remain Phase 2+ decisions.
