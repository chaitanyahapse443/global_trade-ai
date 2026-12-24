/**
 * Deterministic UUID fixtures used in local/dev seed scripts and cross-member
 * integration testing. All associated records are FICTIONAL DEMO DATA.
 */

export const DEMO_FIXTURE_IDS = {
  // Users
  users: {
    platformAdmin: '10000000-0000-4000-8000-000000000001',
    platformVerifier: '10000000-0000-4000-8000-000000000002',
    buyerOwner: '10000000-0000-4000-8000-000000000010',
    buyerProcurement: '10000000-0000-4000-8000-000000000011',
    supplierTextilesOwner: '10000000-0000-4000-8000-000000000020',
    supplierIndustrialOwner: '10000000-0000-4000-8000-000000000030',
  },

  // Organizations
  organizations: {
    buyerNorthstar: '20000000-0000-4000-8000-000000000001',
    supplierKaveriTextiles: '20000000-0000-4000-8000-000000000002',
    supplierHeliosComponents: '20000000-0000-4000-8000-000000000003',
  },

  // Factories
  factories: {
    kaveriCoimbatore: '30000000-0000-4000-8000-000000000001',
    heliosStuttgart: '30000000-0000-4000-8000-000000000002',
  },

  // Product categories
  categories: {
    textiles: '40000000-0000-4000-8000-000000000001',
    organicCottonFabrics: '40000000-0000-4000-8000-000000000002',
    industrialComponents: '40000000-0000-4000-8000-000000000003',
    precisionValves: '40000000-0000-4000-8000-000000000004',
    agriculture: '40000000-0000-4000-8000-000000000005',
  },

  // Products
  products: {
    organicCottonTwill: '50000000-0000-4000-8000-000000000001',
    dyedCombedJersey: '50000000-0000-4000-8000-000000000002',
    stainlessBallValve: '50000000-0000-4000-8000-000000000003',
    hydraulicControlValve: '50000000-0000-4000-8000-000000000004',
  },

  // File assets (placeholder metadata records)
  files: {
    kaveriCottonImage: '60000000-0000-4000-8000-000000000001',
    heliosValveImage: '60000000-0000-4000-8000-000000000002',
    heliosValve3dModel: '60000000-0000-4000-8000-000000000003',
    kaveriGstCertDemo: '60000000-0000-4000-8000-000000000004',
  },

  // Verifications
  verifications: {
    kaveriBusinessIdentity: '70000000-0000-4000-8000-000000000001',
    heliosBusinessIdentity: '70000000-0000-4000-8000-000000000002',
  },
} as const;
