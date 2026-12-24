/**
 * Stable UUID fixtures and non-sensitive demonstration constants for local dev.
 * Mirrors packages/contracts/src/fixtures.ts.
 *
 * SECURITY:
 * - Zero real personal data, real bank details, or real government identifiers.
 * - Password hashes are non-usable placeholder markers until Phase 2 auth.
 */

export const DEMO_IDS = {
  users: {
    platformAdmin: '10000000-0000-4000-8000-000000000001',
    platformVerifier: '10000000-0000-4000-8000-000000000002',
    buyerOwner: '10000000-0000-4000-8000-000000000010',
    buyerProcurement: '10000000-0000-4000-8000-000000000011',
    supplierTextilesOwner: '10000000-0000-4000-8000-000000000020',
    supplierIndustrialOwner: '10000000-0000-4000-8000-000000000030',
  },
  organizations: {
    buyerNorthstar: '20000000-0000-4000-8000-000000000001',
    supplierKaveriTextiles: '20000000-0000-4000-8000-000000000002',
    supplierHeliosComponents: '20000000-0000-4000-8000-000000000003',
  },
  factories: {
    kaveriCoimbatore: '30000000-0000-4000-8000-000000000001',
    heliosStuttgart: '30000000-0000-4000-8000-000000000002',
  },
  categories: {
    textiles: '40000000-0000-4000-8000-000000000001',
    organicCottonFabrics: '40000000-0000-4000-8000-000000000002',
    industrialComponents: '40000000-0000-4000-8000-000000000003',
    precisionValves: '40000000-0000-4000-8000-000000000004',
    agriculture: '40000000-0000-4000-8000-000000000005',
  },
  products: {
    organicCottonTwill: '50000000-0000-4000-8000-000000000001',
    dyedCombedJersey: '50000000-0000-4000-8000-000000000002',
    stainlessBallValve: '50000000-0000-4000-8000-000000000003',
    hydraulicControlValve: '50000000-0000-4000-8000-000000000004',
  },
  files: {
    kaveriCottonImage: '60000000-0000-4000-8000-000000000001',
    heliosValveImage: '60000000-0000-4000-8000-000000000002',
    heliosValve3dModel: '60000000-0000-4000-8000-000000000003',
    kaveriGstCertDemo: '60000000-0000-4000-8000-000000000004',
  },
  verifications: {
    kaveriBusinessIdentity: '70000000-0000-4000-8000-000000000001',
    heliosBusinessIdentity: '70000000-0000-4000-8000-000000000002',
  },
} as const;

export const NON_USABLE_DEMO_PASSWORD_HASH = '!DEMO_ACCOUNT_LOGIN_DISABLED_UNTIL_PHASE_2!';
