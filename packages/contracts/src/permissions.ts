/**
 * Canonical role & permission codes shared across all platform modules.
 * Member 3 (trade) and Member 2 (AI) should follow `<module>:<action>` naming.
 */

export const PLATFORM_ROLES = {
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
  PLATFORM_VERIFIER: 'PLATFORM_VERIFIER',
  PLATFORM_SUPPORT: 'PLATFORM_SUPPORT',
} as const;

export const ORG_ROLES = {
  ORG_OWNER: 'ORG_OWNER',
  ORG_ADMIN: 'ORG_ADMIN',
  ORG_BUYER: 'ORG_BUYER',
  ORG_SUPPLIER: 'ORG_SUPPLIER',
  ORG_CATALOG_MANAGER: 'ORG_CATALOG_MANAGER',
  ORG_VIEWER: 'ORG_VIEWER',
} as const;

export const PERMISSIONS = {
  // Users & platform
  USER_READ_SELF: 'user:read_self',
  USER_UPDATE_SELF: 'user:update_self',
  USER_ADMIN_READ: 'user:admin_read',
  USER_ADMIN_MANAGE: 'user:admin_manage',

  // Organizations & membership
  ORG_CREATE: 'org:create',
  ORG_READ: 'org:read',
  ORG_UPDATE: 'org:update',
  ORG_ARCHIVE: 'org:archive',
  ORG_MANAGE_MEMBERS: 'org:manage_members',
  ORG_INVITE_MEMBERS: 'org:invite_members',
  ORG_MANAGE_FACTORIES: 'org:manage_factories',

  // Business verification
  VERIFICATION_SUBMIT: 'verification:submit',
  VERIFICATION_READ: 'verification:read',
  VERIFICATION_REVIEW: 'verification:review',

  // Product catalog
  PRODUCT_READ: 'product:read',
  PRODUCT_CREATE: 'product:create',
  PRODUCT_UPDATE: 'product:update',
  PRODUCT_PUBLISH: 'product:publish',
  PRODUCT_ARCHIVE: 'product:archive',
  PRODUCT_REVIEW_HS: 'product:review_hs',
  CATEGORY_READ: 'category:read',
  CATEGORY_MANAGE: 'category:manage',

  // Files, notifications, audit
  FILE_UPLOAD: 'file:upload',
  FILE_READ: 'file:read',
  FILE_DELETE: 'file:delete',
  NOTIFICATION_READ_SELF: 'notification:read_self',
  AUDIT_READ_ORG: 'audit:read_org',
  AUDIT_READ_PLATFORM: 'audit:read_platform',

  // Proposed Member 2 (AI) scoped permissions
  AI_SUGGEST_HS: 'ai:suggest_hs',
  AI_SUGGEST_DESCRIPTION: 'ai:suggest_description',
  AI_MARKET_INSIGHTS_READ: 'ai:market_insights_read',

  // Proposed Member 3 (Trade) permissions — implemented by Member 3 in Phase 2+
  TRADE_RFQ_CREATE: 'trade:rfq_create',
  TRADE_RFQ_READ: 'trade:rfq_read',
  TRADE_QUOTE_SUBMIT: 'trade:quote_submit',
  TRADE_ORDER_READ: 'trade:order_read',
  TRADE_ORDER_MANAGE: 'trade:order_manage',
  TRADE_DOCUMENT_MANAGE: 'trade:document_manage',
  TRADE_SHIPMENT_TRACK: 'trade:shipment_track',
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
