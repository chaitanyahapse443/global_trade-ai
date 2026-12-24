import 'dotenv/config';
import {
  AddressType,
  BankVerificationStatus,
  CapacityPeriod,
  DataProvenanceSource,
  FactoryStatus,
  FileAssetStatus,
  FileScanStatus,
  FileVisibility,
  HsCodeStatus,
  IdentifierType,
  MembershipStatus,
  OrganizationCategoryRole,
  OrganizationStatus,
  OrganizationType,
  PrismaClient,
  ProductMediaType,
  ProductStatus,
  ReviewStatus,
  RiskTier,
  RoleScope,
  TradeDirection,
  UserStatus,
  VerificationDecision,
  VerificationDocumentType,
  VerificationStatus,
  VerificationType,
} from '@prisma/client';
import { DEMO_IDS, NON_USABLE_DEMO_PASSWORD_HASH } from './fixtures';
import { COUNTRIES, CURRENCIES, UNITS_OF_MEASURE } from './reference-data';

const prisma = new PrismaClient();

const ROLE_DEFINITIONS = [
  { code: 'PLATFORM_ADMIN', name: 'Platform Administrator', scope: RoleScope.PLATFORM, isSystem: true },
  { code: 'PLATFORM_VERIFIER', name: 'Business Verification Specialist', scope: RoleScope.PLATFORM, isSystem: true },
  { code: 'PLATFORM_SUPPORT', name: 'Platform Support', scope: RoleScope.PLATFORM, isSystem: true },
  { code: 'ORG_OWNER', name: 'Organization Owner', scope: RoleScope.ORGANIZATION, isSystem: true },
  { code: 'ORG_ADMIN', name: 'Organization Administrator', scope: RoleScope.ORGANIZATION, isSystem: true },
  { code: 'ORG_BUYER', name: 'Buyer Representative', scope: RoleScope.ORGANIZATION, isSystem: true },
  { code: 'ORG_SUPPLIER', name: 'Supplier Representative', scope: RoleScope.ORGANIZATION, isSystem: true },
  { code: 'ORG_CATALOG_MANAGER', name: 'Catalog Manager', scope: RoleScope.ORGANIZATION, isSystem: true },
  { code: 'ORG_VIEWER', name: 'Read-Only Viewer', scope: RoleScope.ORGANIZATION, isSystem: true },
] as const;

const PERMISSION_DEFINITIONS = [
  { code: 'user:read_self', module: 'users' },
  { code: 'user:update_self', module: 'users' },
  { code: 'user:admin_read', module: 'users' },
  { code: 'user:admin_manage', module: 'users' },
  { code: 'org:create', module: 'organizations' },
  { code: 'org:read', module: 'organizations' },
  { code: 'org:update', module: 'organizations' },
  { code: 'org:archive', module: 'organizations' },
  { code: 'org:manage_members', module: 'organizations' },
  { code: 'org:invite_members', module: 'organizations' },
  { code: 'org:manage_factories', module: 'organizations' },
  { code: 'verification:submit', module: 'verification' },
  { code: 'verification:read', module: 'verification' },
  { code: 'verification:review', module: 'verification' },
  { code: 'product:read', module: 'catalog' },
  { code: 'product:create', module: 'catalog' },
  { code: 'product:update', module: 'catalog' },
  { code: 'product:publish', module: 'catalog' },
  { code: 'product:archive', module: 'catalog' },
  { code: 'product:review_hs', module: 'catalog' },
  { code: 'category:read', module: 'catalog' },
  { code: 'category:manage', module: 'catalog' },
  { code: 'file:upload', module: 'files' },
  { code: 'file:read', module: 'files' },
  { code: 'file:delete', module: 'files' },
  { code: 'notification:read_self', module: 'notifications' },
  { code: 'audit:read_org', module: 'audit' },
  { code: 'audit:read_platform', module: 'audit' },
  { code: 'ai:suggest_hs', module: 'ai' },
  { code: 'ai:suggest_description', module: 'ai' },
  { code: 'ai:market_insights_read', module: 'ai' },
] as const;

const ROLE_PERMISSION_MAP: Record<string, readonly string[]> = {
  PLATFORM_ADMIN: PERMISSION_DEFINITIONS.map((p) => p.code),
  PLATFORM_VERIFIER: [
    'user:read_self',
    'org:read',
    'verification:read',
    'verification:review',
    'file:read',
    'audit:read_platform',
    'notification:read_self',
  ],
  PLATFORM_SUPPORT: ['user:read_self', 'user:admin_read', 'org:read', 'verification:read', 'product:read', 'notification:read_self'],
  ORG_OWNER: [
    'user:read_self',
    'user:update_self',
    'org:read',
    'org:update',
    'org:archive',
    'org:manage_members',
    'org:invite_members',
    'org:manage_factories',
    'verification:submit',
    'verification:read',
    'product:read',
    'product:create',
    'product:update',
    'product:publish',
    'product:archive',
    'product:review_hs',
    'category:read',
    'file:upload',
    'file:read',
    'file:delete',
    'notification:read_self',
    'audit:read_org',
    'ai:suggest_hs',
    'ai:suggest_description',
    'ai:market_insights_read',
  ],
  ORG_ADMIN: [
    'user:read_self',
    'user:update_self',
    'org:read',
    'org:update',
    'org:manage_members',
    'org:invite_members',
    'org:manage_factories',
    'verification:submit',
    'verification:read',
    'product:read',
    'product:create',
    'product:update',
    'product:publish',
    'product:review_hs',
    'category:read',
    'file:upload',
    'file:read',
    'notification:read_self',
    'audit:read_org',
  ],
  ORG_BUYER: ['user:read_self', 'user:update_self', 'org:read', 'product:read', 'category:read', 'file:upload', 'file:read', 'notification:read_self', 'ai:market_insights_read'],
  ORG_SUPPLIER: [
    'user:read_self',
    'user:update_self',
    'org:read',
    'org:manage_factories',
    'product:read',
    'product:create',
    'product:update',
    'product:review_hs',
    'category:read',
    'file:upload',
    'file:read',
    'notification:read_self',
    'ai:suggest_hs',
    'ai:suggest_description',
  ],
  ORG_CATALOG_MANAGER: ['user:read_self', 'org:read', 'product:read', 'product:create', 'product:update', 'product:publish', 'product:review_hs', 'category:read', 'file:upload', 'file:read'],
  ORG_VIEWER: ['user:read_self', 'org:read', 'product:read', 'category:read', 'notification:read_self'],
};

async function seedReferenceData() {
  for (const country of COUNTRIES) {
    await prisma.country.upsert({
      where: { code: country.code },
      update: { ...country, isActive: true },
      create: { ...country, isActive: true },
    });
  }
  for (const currency of CURRENCIES) {
    await prisma.currency.upsert({
      where: { code: currency.code },
      update: { ...currency, isActive: true },
      create: { ...currency, isActive: true },
    });
  }
  for (const uom of UNITS_OF_MEASURE) {
    await prisma.unitOfMeasure.upsert({
      where: { code: uom.code },
      update: { ...uom, isActive: true },
      create: { ...uom, isActive: true },
    });
  }
}

async function seedRolesAndPermissions() {
  const roleMap = new Map<string, string>();
  const permMap = new Map<string, string>();

  for (const role of ROLE_DEFINITIONS) {
    const record = await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, scope: role.scope, isSystem: role.isSystem },
      create: role,
    });
    roleMap.set(record.code, record.id);
  }

  for (const perm of PERMISSION_DEFINITIONS) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { module: perm.module },
      create: perm,
    });
    permMap.set(record.code, record.id);
  }

  for (const [roleCode, permCodes] of Object.entries(ROLE_PERMISSION_MAP)) {
    const roleId = roleMap.get(roleCode);
    if (!roleId) continue;
    for (const permCode of permCodes) {
      const permissionId = permMap.get(permCode);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId, permissionId } },
        update: {},
        create: { roleId, permissionId },
      });
    }
  }
  return roleMap;
}

async function seedCategories() {
  const categories = [
    {
      id: DEMO_IDS.categories.textiles,
      parentId: null,
      code: 'TEXTILES_APPAREL',
      slug: 'textiles-and-apparel',
      name: 'Textiles & Apparel',
      description: 'Woven, knitted, and technical textiles for international B2B trade.',
      level: 0,
      sortOrder: 1,
      defaultHsChapter: '52',
    },
    {
      id: DEMO_IDS.categories.organicCottonFabrics,
      parentId: DEMO_IDS.categories.textiles,
      code: 'ORGANIC_COTTON_FABRICS',
      slug: 'organic-cotton-fabrics',
      name: 'Organic Cotton Fabrics',
      description: 'Twill, jersey, canvas, and poplin organic cotton yardage.',
      level: 1,
      sortOrder: 1,
      defaultHsChapter: '52',
    },
    {
      id: DEMO_IDS.categories.industrialComponents,
      parentId: null,
      code: 'INDUSTRIAL_COMPONENTS',
      slug: 'industrial-components',
      name: 'Industrial Components',
      description: 'Machined hardware, valves, fittings, and industrial assemblies.',
      level: 0,
      sortOrder: 2,
      defaultHsChapter: '84',
    },
    {
      id: DEMO_IDS.categories.precisionValves,
      parentId: DEMO_IDS.categories.industrialComponents,
      code: 'PRECISION_VALVES',
      slug: 'precision-valves',
      name: 'Precision Valves & Flow Control',
      description: 'Stainless steel ball valves, hydraulic control valves, and manifolds.',
      level: 1,
      sortOrder: 1,
      defaultHsChapter: '84',
    },
    {
      id: DEMO_IDS.categories.agriculture,
      parentId: null,
      code: 'AGRI_COMMODITIES',
      slug: 'agricultural-commodities',
      name: 'Agricultural Commodities',
      description: 'Bulk agricultural exports, spices, grains, and specialty ingredients.',
      level: 0,
      sortOrder: 3,
      defaultHsChapter: '09',
    },
  ];

  for (const cat of categories) {
    await prisma.productCategory.upsert({
      where: { code: cat.code },
      update: {
        parentId: cat.parentId,
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        level: cat.level,
        sortOrder: cat.sortOrder,
        defaultHsChapter: cat.defaultHsChapter,
        isActive: true,
      },
      create: { ...cat, isActive: true },
    });
  }
}

async function seedDemoEntities(roleMap: Map<string, string>) {
  const demoUsers = [
    {
      id: DEMO_IDS.users.platformAdmin,
      email: 'admin@demo-platform.example.test',
      firstName: 'System',
      lastName: 'Admin',
      displayName: 'DEMO Platform Admin',
      jobTitle: 'Platform Administrator (Demo)',
      timezone: 'UTC',
    },
    {
      id: DEMO_IDS.users.platformVerifier,
      email: 'verifier@demo-platform.example.test',
      firstName: 'Maya',
      lastName: 'Rao',
      displayName: 'DEMO Verification Reviewer',
      jobTitle: 'Compliance Reviewer (Demo)',
      timezone: 'Asia/Kolkata',
    },
    {
      id: DEMO_IDS.users.buyerOwner,
      email: 'buyer.owner@demo-northstar.example.test',
      firstName: 'Aarav',
      lastName: 'Mehta',
      displayName: 'DEMO Aarav Mehta',
      jobTitle: 'VP Global Sourcing',
      timezone: 'America/New_York',
    },
    {
      id: DEMO_IDS.users.buyerProcurement,
      email: 'buyer.procurement@demo-northstar.example.test',
      firstName: 'Elena',
      lastName: 'Carter',
      displayName: 'DEMO Elena Carter',
      jobTitle: 'Senior Procurement Manager',
      timezone: 'America/New_York',
    },
    {
      id: DEMO_IDS.users.supplierTextilesOwner,
      email: 'exports@demo-kaveri-textiles.example.test',
      firstName: 'Karthik',
      lastName: 'Sundaram',
      displayName: 'DEMO Karthik Sundaram',
      jobTitle: 'Export Director',
      timezone: 'Asia/Kolkata',
    },
    {
      id: DEMO_IDS.users.supplierIndustrialOwner,
      email: 'sales@demo-helios-components.example.test',
      firstName: 'Lukas',
      lastName: 'Weber',
      displayName: 'DEMO Lukas Weber',
      jobTitle: 'Head of International Sales',
      timezone: 'Europe/Berlin',
    },
  ];

  for (const u of demoUsers) {
    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        email: u.email,
        status: UserStatus.ACTIVE,
        isDemoData: true,
        emailVerifiedAt: new Date('2026-12-01T00:00:00.000Z'),
      },
      create: {
        id: u.id,
        email: u.email,
        passwordHash: NON_USABLE_DEMO_PASSWORD_HASH,
        status: UserStatus.ACTIVE,
        isDemoData: true,
        emailVerifiedAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    });
    await prisma.userProfile.upsert({
      where: { userId: u.id },
      update: {
        firstName: u.firstName,
        lastName: u.lastName,
        displayName: u.displayName,
        jobTitle: u.jobTitle,
        timezone: u.timezone,
      },
      create: {
        userId: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        displayName: u.displayName,
        jobTitle: u.jobTitle,
        timezone: u.timezone,
      },
    });
  }

  // Assign explicit platform-scoped roles to demo platform accounts
  const platformAssignments = [
    { userId: DEMO_IDS.users.platformAdmin, roleCode: 'PLATFORM_ADMIN' },
    { userId: DEMO_IDS.users.platformVerifier, roleCode: 'PLATFORM_VERIFIER' },
  ];
  for (const pa of platformAssignments) {
    const roleId = roleMap.get(pa.roleCode);
    if (!roleId) continue;
    await prisma.platformRoleAssignment.upsert({
      where: { userId_roleId: { userId: pa.userId, roleId } },
      update: { revokedAt: null },
      create: { userId: pa.userId, roleId },
    });
  }

  // Fictional buyer & supplier organizations
  const orgs = [
    {
      id: DEMO_IDS.organizations.buyerNorthstar,
      legalName: 'DEMO Northstar Retail Imports LLC',
      tradeName: 'DEMO Northstar Imports',
      slug: 'demo-northstar-imports',
      organizationType: OrganizationType.IMPORTER,
      status: OrganizationStatus.ACTIVE,
      primaryCountryCode: 'US',
      defaultCurrencyCode: 'USD',
      websiteUrl: 'https://demo-northstar.example.test',
      contactEmail: 'sourcing@demo-northstar.example.test',
      description: 'FICTIONAL DEMO BUYER: Mid-market apparel and industrial goods importer.',
      isBuyer: true,
      isSupplier: false,
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: new Date('2026-12-01T08:00:00.000Z'),
    },
    {
      id: DEMO_IDS.organizations.supplierKaveriTextiles,
      legalName: 'DEMO Kaveri Textiles Pvt Ltd',
      tradeName: 'DEMO Kaveri Textiles',
      slug: 'demo-kaveri-textiles',
      organizationType: OrganizationType.MANUFACTURER,
      status: OrganizationStatus.ACTIVE,
      primaryCountryCode: 'IN',
      defaultCurrencyCode: 'USD',
      websiteUrl: 'https://demo-kaveri-textiles.example.test',
      contactEmail: 'exports@demo-kaveri-textiles.example.test',
      description: 'FICTIONAL DEMO SUPPLIER: Export-oriented organic cotton fabric mill.',
      isBuyer: true,
      isSupplier: true,
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: new Date('2026-12-01T09:00:00.000Z'),
    },
    {
      id: DEMO_IDS.organizations.supplierHeliosComponents,
      legalName: 'DEMO Helios Precision Components GmbH',
      tradeName: 'DEMO Helios Components',
      slug: 'demo-helios-components',
      organizationType: OrganizationType.EXPORTER,
      status: OrganizationStatus.ACTIVE,
      primaryCountryCode: 'DE',
      defaultCurrencyCode: 'EUR',
      websiteUrl: 'https://demo-helios-components.example.test',
      contactEmail: 'sales@demo-helios-components.example.test',
      description: 'FICTIONAL DEMO SUPPLIER: Industrial stainless steel valve exporter.',
      isBuyer: true,
      isSupplier: true,
      verificationStatus: VerificationStatus.VERIFIED,
      verifiedAt: new Date('2026-12-01T10:00:00.000Z'),
    },
  ];

  for (const org of orgs) {
    await prisma.organization.upsert({
      where: { id: org.id },
      update: { ...org, isDemoData: true },
      create: { ...org, isDemoData: true },
    });
  }

  // Memberships & roles
  const memberships = [
    {
      orgId: DEMO_IDS.organizations.buyerNorthstar,
      userId: DEMO_IDS.users.buyerOwner,
      roles: ['ORG_OWNER', 'ORG_BUYER'],
      isDefault: true,
    },
    {
      orgId: DEMO_IDS.organizations.buyerNorthstar,
      userId: DEMO_IDS.users.buyerProcurement,
      roles: ['ORG_BUYER'],
      isDefault: true,
    },
    {
      orgId: DEMO_IDS.organizations.supplierKaveriTextiles,
      userId: DEMO_IDS.users.supplierTextilesOwner,
      roles: ['ORG_OWNER', 'ORG_SUPPLIER'],
      isDefault: true,
    },
    {
      orgId: DEMO_IDS.organizations.supplierHeliosComponents,
      userId: DEMO_IDS.users.supplierIndustrialOwner,
      roles: ['ORG_OWNER', 'ORG_SUPPLIER'],
      isDefault: true,
    },
  ];

  for (const m of memberships) {
    const membership = await prisma.organizationMembership.upsert({
      where: { organizationId_userId: { organizationId: m.orgId, userId: m.userId } },
      update: { status: MembershipStatus.ACTIVE, isDefault: m.isDefault },
      create: {
        organizationId: m.orgId,
        userId: m.userId,
        status: MembershipStatus.ACTIVE,
        isDefault: m.isDefault,
        joinedAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    });
    for (const roleCode of m.roles) {
      const roleId = roleMap.get(roleCode);
      if (!roleId) continue;
      await prisma.membershipRole.upsert({
        where: { membershipId_roleId: { membershipId: membership.id, roleId } },
        update: {},
        create: { membershipId: membership.id, roleId },
      });
    }
  }

  // Addresses (fictional)
  const addresses = [
    {
      id: '80000000-0000-4000-8000-000000000001',
      organizationId: DEMO_IDS.organizations.buyerNorthstar,
      addressType: AddressType.HEADQUARTERS,
      line1: '100 Demo Commerce Plaza, Suite 400',
      city: 'Newark',
      stateProvince: 'NJ',
      postalCode: '07102',
      countryCode: 'US',
      isPrimary: true,
    },
    {
      id: '80000000-0000-4000-8000-000000000002',
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      addressType: AddressType.REGISTERED_OFFICE,
      line1: '42 Demo Textile Park Road',
      city: 'Coimbatore',
      stateProvince: 'Tamil Nadu',
      postalCode: '641001',
      countryCode: 'IN',
      isPrimary: true,
    },
    {
      id: '80000000-0000-4000-8000-000000000003',
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      addressType: AddressType.REGISTERED_OFFICE,
      line1: 'Demo-Industriestrasse 18',
      city: 'Stuttgart',
      stateProvince: 'Baden-Württemberg',
      postalCode: '70173',
      countryCode: 'DE',
      isPrimary: true,
    },
  ];
  for (const addr of addresses) {
    await prisma.organizationAddress.upsert({ where: { id: addr.id }, update: addr, create: addr });
  }

  // Fictional identifiers (explicitly prefixed DEMO-)
  const identifiers = [
    {
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      identifierType: IdentifierType.GST,
      identifierValue: 'DEMO-GST-IN-0001',
      issuingCountryCode: 'IN',
      issuingAuthority: 'DEMO Registry',
      verificationStatus: VerificationStatus.VERIFIED,
    },
    {
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      identifierType: IdentifierType.IEC,
      identifierValue: 'DEMO-IEC-IN-0001',
      issuingCountryCode: 'IN',
      issuingAuthority: 'DEMO DGFT Placeholder',
      verificationStatus: VerificationStatus.VERIFIED,
    },
    {
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      identifierType: IdentifierType.VAT,
      identifierValue: 'DEMO-VAT-DE-0001',
      issuingCountryCode: 'DE',
      issuingAuthority: 'DEMO EU Registry',
      verificationStatus: VerificationStatus.VERIFIED,
    },
  ];
  for (const ident of identifiers) {
    await prisma.organizationIdentifier.upsert({
      where: {
        organizationId_identifierType_issuingCountryCode: {
          organizationId: ident.organizationId,
          identifierType: ident.identifierType,
          issuingCountryCode: ident.issuingCountryCode,
        },
      },
      update: { ...ident, isDemoData: true },
      create: { ...ident, isDemoData: true },
    });
  }

  // Trade profiles & trade countries
  await prisma.organizationTradeProfile.upsert({
    where: { organizationId: DEMO_IDS.organizations.supplierKaveriTextiles },
    update: {},
    create: {
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      yearEstablished: 2012,
      employeeCountRange: '201-500',
      annualTurnoverRange: '10M-50M',
      annualTurnoverCurrency: 'USD',
      exportExperienceYears: 11,
      incotermsSupported: ['FOB', 'CIF', 'EXW'],
      paymentTermsSupported: ['LC', 'TT_30_70'],
      languagesSupported: ['en', 'ta', 'hi'],
      exportMarketsSummary: 'DEMO: North America, EU, UAE',
    },
  });
  await prisma.organizationTradeProfile.upsert({
    where: { organizationId: DEMO_IDS.organizations.supplierHeliosComponents },
    update: {},
    create: {
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      yearEstablished: 2005,
      employeeCountRange: '51-200',
      annualTurnoverRange: '5M-25M',
      annualTurnoverCurrency: 'EUR',
      exportExperienceYears: 18,
      incotermsSupported: ['EXW', 'FOB', 'CIF', 'DDP'],
      paymentTermsSupported: ['LC', 'NET_30'],
      languagesSupported: ['de', 'en'],
      exportMarketsSummary: 'DEMO: EU, North America, Asia-Pacific',
    },
  });

  await prisma.organizationTradeCountry.upsert({
    where: {
      organizationId_countryCode_direction: {
        organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
        countryCode: 'US',
        direction: TradeDirection.EXPORT,
      },
    },
    update: {},
    create: {
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      countryCode: 'US',
      direction: TradeDirection.EXPORT,
      priority: 1,
    },
  });
  await prisma.organizationCategory.upsert({
    where: {
      organizationId_categoryId_role: {
        organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
        categoryId: DEMO_IDS.categories.organicCottonFabrics,
        role: OrganizationCategoryRole.SUPPLIER,
      },
    },
    update: {},
    create: {
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      categoryId: DEMO_IDS.categories.organicCottonFabrics,
      role: OrganizationCategoryRole.SUPPLIER,
    },
  });

  // Factories
  await prisma.factory.upsert({
    where: { id: DEMO_IDS.factories.kaveriCoimbatore },
    update: {},
    create: {
      id: DEMO_IDS.factories.kaveriCoimbatore,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      name: 'DEMO Coimbatore Weaving Mill Unit 1',
      factoryCode: 'DEMO-KVT-UNIT1',
      addressLine1: 'Plot 12, Demo Industrial Estate',
      city: 'Coimbatore',
      stateProvince: 'Tamil Nadu',
      countryCode: 'IN',
      areaSqMeters: '8500.00',
      productionLines: 6,
      workforceCount: 240,
      capacitySummary: 'DEMO: 180,000 meters/month woven and knitted organic cotton fabrics.',
      status: FactoryStatus.ACTIVE,
    },
  });
  await prisma.factory.upsert({
    where: { id: DEMO_IDS.factories.heliosStuttgart },
    update: {},
    create: {
      id: DEMO_IDS.factories.heliosStuttgart,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      name: 'DEMO Stuttgart CNC Assembly Plant',
      factoryCode: 'DEMO-HLS-DE01',
      addressLine1: 'Demo-Industriestrasse 18',
      city: 'Stuttgart',
      stateProvince: 'Baden-Württemberg',
      countryCode: 'DE',
      areaSqMeters: '4200.00',
      productionLines: 4,
      workforceCount: 85,
      capacitySummary: 'DEMO: 12,000 precision stainless valve units/month.',
      status: FactoryStatus.ACTIVE,
    },
  });

  // Placeholder file metadata records
  const files = [
    {
      id: DEMO_IDS.files.kaveriCottonImage,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      uploadedByUserId: DEMO_IDS.users.supplierTextilesOwner,
      bucket: 'nbk-globaltrade-dev',
      objectKey: 'demo/kaveri/cotton-twill-280gsm.jpg',
      originalFilename: 'demo-cotton-twill.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: BigInt(245760),
      visibility: FileVisibility.PUBLIC,
      scanStatus: FileScanStatus.CLEAN,
      status: FileAssetStatus.ACTIVE,
    },
    {
      id: DEMO_IDS.files.heliosValveImage,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      uploadedByUserId: DEMO_IDS.users.supplierIndustrialOwner,
      bucket: 'nbk-globaltrade-dev',
      objectKey: 'demo/helios/stainless-ball-valve.png',
      originalFilename: 'demo-ball-valve.png',
      mimeType: 'image/png',
      sizeBytes: BigInt(512000),
      visibility: FileVisibility.PUBLIC,
      scanStatus: FileScanStatus.CLEAN,
      status: FileAssetStatus.ACTIVE,
    },
    {
      id: DEMO_IDS.files.heliosValve3dModel,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      uploadedByUserId: DEMO_IDS.users.supplierIndustrialOwner,
      bucket: 'nbk-globaltrade-dev',
      objectKey: 'demo/helios/stainless-ball-valve.glb',
      originalFilename: 'demo-ball-valve.glb',
      mimeType: 'model/gltf-binary',
      sizeBytes: BigInt(1843200),
      visibility: FileVisibility.AUTHENTICATED,
      scanStatus: FileScanStatus.CLEAN,
      status: FileAssetStatus.ACTIVE,
    },
    {
      id: DEMO_IDS.files.kaveriGstCertDemo,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      uploadedByUserId: DEMO_IDS.users.supplierTextilesOwner,
      bucket: 'nbk-globaltrade-dev',
      objectKey: 'demo/kaveri/verification/demo-gst-placeholder.pdf',
      originalFilename: 'demo-gst-placeholder.pdf',
      mimeType: 'application/pdf',
      sizeBytes: BigInt(102400),
      visibility: FileVisibility.ORGANIZATION,
      scanStatus: FileScanStatus.CLEAN,
      status: FileAssetStatus.ACTIVE,
    },
  ];
  for (const file of files) {
    await prisma.fileAsset.upsert({
      where: { id: file.id },
      update: { isDemoData: true },
      create: { ...file, isDemoData: true },
    });
  }

  // Demo verification record + safe bank reference placeholder (NO real bank info)
  await prisma.businessVerification.upsert({
    where: { id: DEMO_IDS.verifications.kaveriBusinessIdentity },
    update: {},
    create: {
      id: DEMO_IDS.verifications.kaveriBusinessIdentity,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      verificationType: VerificationType.BUSINESS_IDENTITY,
      status: VerificationStatus.VERIFIED,
      riskTier: RiskTier.LOW,
      submittedAt: new Date('2026-11-28T09:00:00.000Z'),
      reviewedAt: new Date('2026-12-01T09:00:00.000Z'),
      notes: 'FICTIONAL DEMO VERIFICATION RECORD — not a real government verification.',
      isDemoData: true,
    },
  });
  await prisma.verificationDocument.upsert({
    where: { id: '90000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '90000000-0000-4000-8000-000000000001',
      verificationId: DEMO_IDS.verifications.kaveriBusinessIdentity,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      fileAssetId: DEMO_IDS.files.kaveriGstCertDemo,
      documentType: VerificationDocumentType.GST_CERTIFICATE,
      documentNumber: 'DEMO-GST-DOC-0001',
      issuedBy: 'DEMO Authority Placeholder',
      status: ReviewStatus.APPROVED,
    },
  });
  await prisma.verificationReview.upsert({
    where: { id: '91000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '91000000-0000-4000-8000-000000000001',
      verificationId: DEMO_IDS.verifications.kaveriBusinessIdentity,
      reviewerUserId: DEMO_IDS.users.platformVerifier,
      decision: VerificationDecision.APPROVED,
      rationale: 'DEMO review record for local workflow testing.',
    },
  });
  await prisma.bankVerificationReference.upsert({
    where: {
      providerName_providerReferenceId: {
        providerName: 'DEMO_SANDBOX_PROVIDER',
        providerReferenceId: 'demo_bank_ref_kaveri_0001',
      },
    },
    update: {},
    create: {
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      verificationId: DEMO_IDS.verifications.kaveriBusinessIdentity,
      providerName: 'DEMO_SANDBOX_PROVIDER',
      providerReferenceId: 'demo_bank_ref_kaveri_0001',
      accountHolderName: 'DEMO Kaveri Textiles Pvt Ltd',
      bankName: 'DEMO Fictional Commercial Bank',
      countryCode: 'IN',
      currencyCode: 'USD',
      accountLast4: '0000',
      verificationStatus: BankVerificationStatus.VERIFIED,
      verifiedAt: new Date('2026-12-01T09:00:00.000Z'),
      isDemoData: true,
    },
  });

  // Sample products with specs, packaging, pricing tiers, HS code candidates, media
  const products = [
    {
      id: DEMO_IDS.products.organicCottonTwill,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      categoryId: DEMO_IDS.categories.organicCottonFabrics,
      sku: 'DEMO-KVT-OCT-280',
      slug: 'demo-organic-cotton-twill-280gsm',
      name: 'DEMO Organic Cotton Twill Fabric (280 GSM)',
      shortDescription: 'Fictional demo export fabric suited for workwear and apparel manufacturing.',
      description: 'DEMO record: 100% organic cotton 3/1 twill weave fabric produced in demo mill.',
      internationalDescription: 'DEMO: Woven fabrics of cotton, >=85% cotton, dyed twill, 280 g/m2.',
      hsCode: '520932',
      hsCodeStatus: HsCodeStatus.VERIFIED,
      hsCodeSource: DataProvenanceSource.HUMAN,
      hsCodeReviewedByUserId: DEMO_IDS.users.supplierTextilesOwner,
      hsCodeReviewedAt: new Date('2026-12-02T10:00:00.000Z'),
      keywords: ['organic cotton', 'twill', '280 gsm', 'export fabric', 'demo'],
      countryOfOriginCode: 'IN',
      moqQuantity: '500.0000',
      unitOfMeasureCode: 'MTR',
      currencyCode: 'USD',
      unitPriceMin: '3.8500',
      unitPriceMax: '4.6000',
      productionCapacityQty: '120000.0000',
      productionCapacityPeriod: CapacityPeriod.MONTH,
      leadTimeMinDays: 21,
      leadTimeMaxDays: 35,
      status: ProductStatus.PUBLISHED,
      publishedAt: new Date('2026-12-02T10:30:00.000Z'),
    },
    {
      id: DEMO_IDS.products.dyedCombedJersey,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      categoryId: DEMO_IDS.categories.organicCottonFabrics,
      sku: 'DEMO-KVT-DCJ-180',
      slug: 'demo-dyed-combed-jersey-180gsm',
      name: 'DEMO Dyed Combed Single Jersey (180 GSM)',
      shortDescription: 'Fictional draft demo knitted fabric awaiting HS review.',
      description: 'DEMO record: Reactive dyed combed cotton single jersey.',
      hsCode: null,
      hsCodeStatus: HsCodeStatus.HUMAN_REVIEW_REQUIRED,
      hsCodeSource: null,
      keywords: ['single jersey', 'combed cotton', '180 gsm', 'demo'],
      countryOfOriginCode: 'IN',
      moqQuantity: '1000.0000',
      unitOfMeasureCode: 'KG',
      currencyCode: 'USD',
      unitPriceMin: '6.2000',
      unitPriceMax: '7.1000',
      productionCapacityQty: '45000.0000',
      productionCapacityPeriod: CapacityPeriod.MONTH,
      leadTimeMinDays: 18,
      leadTimeMaxDays: 28,
      status: ProductStatus.DRAFT,
    },
    {
      id: DEMO_IDS.products.stainlessBallValve,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      categoryId: DEMO_IDS.categories.precisionValves,
      sku: 'DEMO-HLS-BV-316-DN50',
      slug: 'demo-stainless-ball-valve-dn50',
      name: 'DEMO Stainless Steel 316L Flanged Ball Valve (DN50)',
      shortDescription: 'Fictional demo industrial flow-control valve for B2B export catalogs.',
      description: 'DEMO record: 2-piece full-bore SS316L flanged ball valve rated PN40.',
      internationalDescription: 'DEMO: Taps, cocks, valves for pipes, boiler shells, tanks — ball valve.',
      hsCode: '848180',
      hsCodeStatus: HsCodeStatus.VERIFIED,
      hsCodeSource: DataProvenanceSource.HUMAN,
      hsCodeReviewedByUserId: DEMO_IDS.users.supplierIndustrialOwner,
      hsCodeReviewedAt: new Date('2026-12-03T11:00:00.000Z'),
      keywords: ['ball valve', 'ss316l', 'dn50', 'industrial valve', 'demo'],
      countryOfOriginCode: 'DE',
      moqQuantity: '10.0000',
      unitOfMeasureCode: 'PCS',
      currencyCode: 'EUR',
      unitPriceMin: '115.0000',
      unitPriceMax: '142.5000',
      productionCapacityQty: '4000.0000',
      productionCapacityPeriod: CapacityPeriod.MONTH,
      leadTimeMinDays: 14,
      leadTimeMaxDays: 25,
      status: ProductStatus.PUBLISHED,
      publishedAt: new Date('2026-12-03T12:00:00.000Z'),
    },
    {
      id: DEMO_IDS.products.hydraulicControlValve,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      categoryId: DEMO_IDS.categories.precisionValves,
      sku: 'DEMO-HLS-HCV-24V',
      slug: 'demo-hydraulic-control-valve-24v',
      name: 'DEMO Proportional Hydraulic Control Valve (24V DC)',
      shortDescription: 'Fictional demo proportional valve for heavy machinery integrators.',
      description: 'DEMO record: High-pressure hydraulic manifold valve assembly.',
      hsCode: '848120',
      hsCodeStatus: HsCodeStatus.CANDIDATE,
      hsCodeSource: DataProvenanceSource.AI_SUGGESTED,
      hsCodeConfidence: '0.8925',
      keywords: ['hydraulic valve', 'proportional', '24v', 'demo'],
      countryOfOriginCode: 'DE',
      moqQuantity: '5.0000',
      unitOfMeasureCode: 'PCS',
      currencyCode: 'EUR',
      unitPriceMin: '240.0000',
      unitPriceMax: '295.0000',
      productionCapacityQty: '1500.0000',
      productionCapacityPeriod: CapacityPeriod.MONTH,
      leadTimeMinDays: 20,
      leadTimeMaxDays: 35,
      status: ProductStatus.DRAFT,
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: { isDemoData: true },
      create: { ...p, isDemoData: true },
    });
  }

  // HS code candidate demonstrating provenance & human review workflow
  await prisma.productHsCodeCandidate.upsert({
    where: {
      productId_hsCode_source: {
        productId: DEMO_IDS.products.hydraulicControlValve,
        hsCode: '848120',
        source: DataProvenanceSource.AI_SUGGESTED,
      },
    },
    update: {},
    create: {
      productId: DEMO_IDS.products.hydraulicControlValve,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      hsCode: '848120',
      description: 'DEMO AI suggestion: Valves for oleohydraulic or pneumatic transmissions.',
      source: DataProvenanceSource.AI_SUGGESTED,
      modelVersion: 'demo-fixture-v0',
      confidence: '0.8925',
      reviewStatus: ReviewStatus.PENDING,
    },
  });

  // Product media (image + 3D model reference)
  await prisma.productMedia.upsert({
    where: {
      productId_fileAssetId: {
        productId: DEMO_IDS.products.organicCottonTwill,
        fileAssetId: DEMO_IDS.files.kaveriCottonImage,
      },
    },
    update: {},
    create: {
      productId: DEMO_IDS.products.organicCottonTwill,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      fileAssetId: DEMO_IDS.files.kaveriCottonImage,
      mediaType: ProductMediaType.IMAGE,
      altText: 'DEMO organic cotton twill swatch',
      sortOrder: 0,
      isPrimary: true,
    },
  });
  await prisma.productMedia.upsert({
    where: {
      productId_fileAssetId: {
        productId: DEMO_IDS.products.stainlessBallValve,
        fileAssetId: DEMO_IDS.files.heliosValveImage,
      },
    },
    update: {},
    create: {
      productId: DEMO_IDS.products.stainlessBallValve,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      fileAssetId: DEMO_IDS.files.heliosValveImage,
      mediaType: ProductMediaType.IMAGE,
      altText: 'DEMO stainless steel DN50 ball valve',
      sortOrder: 0,
      isPrimary: true,
    },
  });
  await prisma.productMedia.upsert({
    where: {
      productId_fileAssetId: {
        productId: DEMO_IDS.products.stainlessBallValve,
        fileAssetId: DEMO_IDS.files.heliosValve3dModel,
      },
    },
    update: {},
    create: {
      productId: DEMO_IDS.products.stainlessBallValve,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      fileAssetId: DEMO_IDS.files.heliosValve3dModel,
      mediaType: ProductMediaType.MODEL_3D,
      altText: 'DEMO 3D glTF model for DN50 ball valve',
      sortOrder: 1,
      isPrimary: false,
    },
  });

  // Specifications, packaging, pricing tiers (idempotent fixed IDs)
  await prisma.productSpecification.upsert({
    where: { id: '92000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '92000000-0000-4000-8000-000000000001',
      productId: DEMO_IDS.products.organicCottonTwill,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      groupName: 'Fabric',
      specKey: 'Weight',
      specValue: '280',
      unitOfMeasureCode: 'GRM',
      sortOrder: 0,
      isFilterable: true,
    },
  });
  await prisma.productSpecification.upsert({
    where: { id: '92000000-0000-4000-8000-000000000002' },
    update: {},
    create: {
      id: '92000000-0000-4000-8000-000000000002',
      productId: DEMO_IDS.products.stainlessBallValve,
      organizationId: DEMO_IDS.organizations.supplierHeliosComponents,
      groupName: 'Mechanical',
      specKey: 'Pressure Rating',
      specValue: 'PN40',
      sortOrder: 0,
      isFilterable: true,
    },
  });

  await prisma.productPackaging.upsert({
    where: { id: '93000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '93000000-0000-4000-8000-000000000001',
      productId: DEMO_IDS.products.organicCottonTwill,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      packagingType: 'Export Bale / Roll',
      unitsPerPackage: '100.0000',
      unitOfMeasureCode: 'MTR',
      netWeightKg: '42.0000',
      grossWeightKg: '44.5000',
      volumeCbm: '0.1800',
      isDefault: true,
    },
  });

  await prisma.productPricingTier.upsert({
    where: { id: '94000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '94000000-0000-4000-8000-000000000001',
      productId: DEMO_IDS.products.organicCottonTwill,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      minQuantity: '500.0000',
      maxQuantity: '1999.0000',
      unitPrice: '4.6000',
      currencyCode: 'USD',
      incoterm: 'FOB',
    },
  });
  await prisma.productPricingTier.upsert({
    where: { id: '94000000-0000-4000-8000-000000000002' },
    update: {},
    create: {
      id: '94000000-0000-4000-8000-000000000002',
      productId: DEMO_IDS.products.organicCottonTwill,
      organizationId: DEMO_IDS.organizations.supplierKaveriTextiles,
      minQuantity: '2000.0000',
      maxQuantity: null,
      unitPrice: '3.8500',
      currencyCode: 'USD',
      incoterm: 'FOB',
    },
  });
}

async function main() {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const seedDemoEnabled = (process.env.SEED_DEMO_DATA ?? 'true').toLowerCase() !== 'false';

  console.log(`[seed] Starting deterministic seed (NODE_ENV=${nodeEnv}, SEED_DEMO_DATA=${seedDemoEnabled})`);

  await seedReferenceData();
  const roleMap = await seedRolesAndPermissions();
  await seedCategories();

  if (nodeEnv === 'production') {
    console.warn('[seed] NODE_ENV=production detected — skipping ALL demonstration users, organizations, and products.');
  } else if (!seedDemoEnabled) {
    console.log('[seed] SEED_DEMO_DATA=false — skipping demonstration records.');
  } else {
    await seedDemoEntities(roleMap);
  }

  console.log('[seed] Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('[seed] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
