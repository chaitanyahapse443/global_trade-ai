/**
 * Versioned API endpoint catalog — clearly distinguishing IMPLEMENTED (Phase 1)
 * from PROPOSED (Phase 2+ / Member 2 / Member 3) contracts.
 */

export type EndpointStatus = 'IMPLEMENTED' | 'PROPOSED';
export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface EndpointContract {
  id: string;
  domain: string;
  owner: 'Member 1' | 'Member 2' | 'Member 3';
  status: EndpointStatus;
  method: HttpMethod;
  path: string; // Relative to API_VERSION_PREFIX (/api/v1)
  authRequired: boolean;
  permissions: string[];
  summary: string;
}

export const API_ENDPOINTS_V1: readonly EndpointContract[] = [
  // ---- Health (IMPLEMENTED in Phase 1) ----
  {
    id: 'health.live',
    domain: 'health',
    owner: 'Member 1',
    status: 'IMPLEMENTED',
    method: 'GET',
    path: '/health/live',
    authRequired: false,
    permissions: [],
    summary: 'Liveness probe confirming API process is responsive.',
  },
  {
    id: 'health.ready',
    domain: 'health',
    owner: 'Member 1',
    status: 'IMPLEMENTED',
    method: 'GET',
    path: '/health/ready',
    authRequired: false,
    permissions: [],
    summary: 'Readiness probe checking PostgreSQL connectivity and pgvector availability.',
  },

  // ---- Authentication (PROPOSED for Phase 2) ----
  {
    id: 'auth.register',
    domain: 'auth',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/auth/register',
    authRequired: false,
    permissions: [],
    summary: 'Register a new user account and send email verification token.',
  },
  {
    id: 'auth.login',
    domain: 'auth',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/auth/login',
    authRequired: false,
    permissions: [],
    summary: 'Authenticate with email/password and issue access + refresh tokens.',
  },
  {
    id: 'auth.refresh',
    domain: 'auth',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/auth/refresh',
    authRequired: false,
    permissions: [],
    summary: 'Rotate refresh token and issue a new access token.',
  },
  {
    id: 'auth.logout',
    domain: 'auth',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/auth/logout',
    authRequired: true,
    permissions: [],
    summary: 'Revoke current session refresh token.',
  },

  // ---- Users (PROPOSED for Phase 2) ----
  {
    id: 'users.me',
    domain: 'users',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/users/me',
    authRequired: true,
    permissions: ['user:read_self'],
    summary: 'Return authenticated user profile and active memberships.',
  },
  {
    id: 'users.updateMe',
    domain: 'users',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'PATCH',
    path: '/users/me',
    authRequired: true,
    permissions: ['user:update_self'],
    summary: 'Update authenticated user profile metadata.',
  },

  // ---- Organizations & Membership (PROPOSED for Phase 2) ----
  {
    id: 'orgs.create',
    domain: 'organizations',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/organizations',
    authRequired: true,
    permissions: ['org:create'],
    summary: 'Create a new buyer/supplier organization and assign creator as ORG_OWNER.',
  },
  {
    id: 'orgs.getById',
    domain: 'organizations',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/organizations/:organizationId',
    authRequired: true,
    permissions: ['org:read'],
    summary: 'Retrieve organization details scoped to member or public verified profile.',
  },
  {
    id: 'orgs.members.list',
    domain: 'organization-membership',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/organizations/:organizationId/members',
    authRequired: true,
    permissions: ['org:manage_members'],
    summary: 'List organization memberships and assigned roles.',
  },
  {
    id: 'orgs.invitations.create',
    domain: 'organization-membership',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/organizations/:organizationId/invitations',
    authRequired: true,
    permissions: ['org:invite_members'],
    summary: 'Invite a user by email to join the organization with a specific role.',
  },

  // ---- Business Verification (PROPOSED for Phase 2) ----
  {
    id: 'verifications.submit',
    domain: 'business-verification',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/organizations/:organizationId/verifications',
    authRequired: true,
    permissions: ['verification:submit'],
    summary: 'Submit business verification dossier and supporting documents.',
  },
  {
    id: 'verifications.review',
    domain: 'business-verification',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/admin/verifications/:verificationId/reviews',
    authRequired: true,
    permissions: ['verification:review'],
    summary: 'Record verifier decision (approved/rejected/needs more info) with audit log.',
  },

  // ---- Products & Categories (PROPOSED for Phase 2) ----
  {
    id: 'categories.list',
    domain: 'categories',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/categories',
    authRequired: false,
    permissions: [],
    summary: 'List hierarchical active product categories.',
  },
  {
    id: 'products.list',
    domain: 'products',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/products',
    authRequired: false,
    permissions: [],
    summary: 'Search and filter published catalog products (or tenant drafts when scoped).',
  },
  {
    id: 'products.create',
    domain: 'products',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/organizations/:organizationId/products',
    authRequired: true,
    permissions: ['product:create'],
    summary: 'Create a draft product under the active tenant organization.',
  },
  {
    id: 'products.hsCandidates.review',
    domain: 'products',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/organizations/:organizationId/products/:productId/hs-candidates/:candidateId/review',
    authRequired: true,
    permissions: ['product:review_hs'],
    summary: 'Approve or reject a human or AI-suggested HS code candidate.',
  },

  // ---- Files, Notifications, Audit (PROPOSED for Phase 2) ----
  {
    id: 'files.presignUpload',
    domain: 'files',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/files/presign-upload',
    authRequired: true,
    permissions: ['file:upload'],
    summary: 'Create a pending FileAsset record and return a short-lived S3 presigned URL.',
  },
  {
    id: 'notifications.list',
    domain: 'notifications',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/notifications',
    authRequired: true,
    permissions: ['notification:read_self'],
    summary: 'List paginated notifications for the authenticated user.',
  },
  {
    id: 'audit.listOrg',
    domain: 'audit',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/organizations/:organizationId/audit-logs',
    authRequired: true,
    permissions: ['audit:read_org'],
    summary: 'Query append-only organization audit records.',
  },

  // ---- AI Service Integration Boundary (PROPOSED — Member 1 / Member 2) ----
  {
    id: 'internal.ai.products.get',
    domain: 'ai-integration',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'GET',
    path: '/internal/ai/organizations/:organizationId/products/:productId',
    authRequired: true,
    permissions: ['ai:suggest_hs', 'ai:suggest_description'],
    summary: 'Scoped service-to-service read for AI enrichment (no raw DB access).',
  },
  {
    id: 'internal.ai.products.hsCandidates.create',
    domain: 'ai-integration',
    owner: 'Member 1',
    status: 'PROPOSED',
    method: 'POST',
    path: '/internal/ai/organizations/:organizationId/products/:productId/hs-candidates',
    authRequired: true,
    permissions: ['ai:suggest_hs'],
    summary: 'Submit AI-suggested HS code candidate with provenance for human review.',
  },

  // ---- Trade Module Integration (PROPOSED — Member 3) ----
  {
    id: 'trade.rfqs.list',
    domain: 'trade-integration',
    owner: 'Member 3',
    status: 'PROPOSED',
    method: 'GET',
    path: '/trade/rfqs',
    authRequired: true,
    permissions: ['trade:rfq_read'],
    summary: 'Placeholder contract owned by Member 3 for buyer/supplier RFQ listing.',
  },
  {
    id: 'trade.orders.list',
    domain: 'trade-integration',
    owner: 'Member 3',
    status: 'PROPOSED',
    method: 'GET',
    path: '/trade/orders',
    authRequired: true,
    permissions: ['trade:order_read'],
    summary: 'Placeholder contract owned by Member 3 for order management.',
  },
] as const;
