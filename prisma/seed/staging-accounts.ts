/**
 * Safe STAGING-ONLY test account bootstrap script.
 *
 * SECURITY GUARANTEES:
 * 1. HARD BLOCKS execution when NODE_ENV === 'production'.
 * 2. Requires explicit opt-in: ALLOW_STAGING_TEST_ACCOUNTS=true.
 * 3. Contains ZERO hardcoded passwords — reads strong passwords strictly from
 *    STAGING_*_PASSWORD env vars (>= 12 chars).
 * 4. Creates clearly marked synthetic @staging.nbk-globaltrade.test accounts
 *    with Argon2id hashes and is completely idempotent.
 * 5. Does NOT modify or weaken prisma/seed/seed.ts.
 */
import 'dotenv/config';
import argon2 from 'argon2';
import { MembershipStatus, PrismaClient, UserStatus } from '@prisma/client';
import { DEMO_IDS } from './fixtures';

const nodeEnv = (process.env.NODE_ENV ?? 'development').trim().toLowerCase();
if (nodeEnv === 'production') {
  console.error('[staging-accounts] BLOCKED: Refusing to run in NODE_ENV=production.');
  process.exit(1);
}
if ((process.env.ALLOW_STAGING_TEST_ACCOUNTS ?? '').trim().toLowerCase() !== 'true') {
  console.error(
    '[staging-accounts] BLOCKED: Set ALLOW_STAGING_TEST_ACCOUNTS=true explicitly to run.',
  );
  process.exit(1);
}

// Explicit target-host guard: prevent accidentally seeding an unintended DB
const targetDbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL || '';
if (!targetDbUrl) {
  console.error('[staging-accounts] BLOCKED: DATABASE_URL or DIRECT_URL must be set.');
  process.exit(1);
}
const expectedProjectRef = (process.env.STAGING_EXPECTED_DB_SUBSTRING ?? '').trim();
if (nodeEnv === 'staging' && (!expectedProjectRef || !targetDbUrl.includes(expectedProjectRef))) {
  console.error(
    '[staging-accounts] BLOCKED: In NODE_ENV=staging, set STAGING_EXPECTED_DB_SUBSTRING to confirm target DB (e.g. pkjoislvtjnunjnkfvwl).',
  );
  process.exit(1);
}

const REQUIRED_ENV = [
  'STAGING_BUYER_PASSWORD',
  'STAGING_SUPPLIER_PASSWORD',
  'STAGING_ADMIN_PASSWORD',
  'STAGING_VERIFIER_PASSWORD',
] as const;

for (const key of REQUIRED_ENV) {
  const val = process.env[key] ?? '';
  if (val.length < 12) {
    console.error(`[staging-accounts] ERROR: ${key} must be set and >= 12 characters.`);
    process.exit(1);
  }
}

const memoryCost = Number.parseInt(process.env.ARGON2_MEMORY_COST_KIB ?? '32768', 10);
const timeCost = Number.parseInt(process.env.ARGON2_TIME_COST ?? '3', 10);
const parallelism = Number.parseInt(process.env.ARGON2_PARALLELISM ?? '1', 10);

const prisma = new PrismaClient();

async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, {
    type: argon2.argon2id,
    memoryCost,
    timeCost,
    parallelism,
  });
}

async function main() {
  const now = new Date();
  const accounts = [
    {
      email: 'buyer@staging.nbk-globaltrade.test',
      password: process.env.STAGING_BUYER_PASSWORD!,
      firstName: 'Staging',
      lastName: 'Buyer',
      jobTitle: 'Synthetic Buyer Account',
      orgId: DEMO_IDS.organizations.buyerNorthstar,
      orgRoles: ['ORG_OWNER', 'ORG_BUYER'],
      platformRoles: [] as string[],
    },
    {
      email: 'supplier@staging.nbk-globaltrade.test',
      password: process.env.STAGING_SUPPLIER_PASSWORD!,
      firstName: 'Staging',
      lastName: 'Supplier',
      jobTitle: 'Synthetic Supplier Account',
      orgId: DEMO_IDS.organizations.supplierKaveriTextiles,
      orgRoles: ['ORG_OWNER', 'ORG_SUPPLIER'],
      platformRoles: [] as string[],
    },
    {
      email: 'admin@staging.nbk-globaltrade.test',
      password: process.env.STAGING_ADMIN_PASSWORD!,
      firstName: 'Staging',
      lastName: 'Admin',
      jobTitle: 'Synthetic Platform Admin',
      orgId: null,
      orgRoles: [] as string[],
      platformRoles: ['PLATFORM_ADMIN'],
    },
    {
      email: 'verifier@staging.nbk-globaltrade.test',
      password: process.env.STAGING_VERIFIER_PASSWORD!,
      firstName: 'Staging',
      lastName: 'Verifier',
      jobTitle: 'Synthetic Verification Reviewer',
      orgId: null,
      orgRoles: [] as string[],
      platformRoles: ['PLATFORM_VERIFIER'],
    },
  ];

  for (const acct of accounts) {
    const passwordHash = await hashPassword(acct.password);
    const user = await prisma.user.upsert({
      where: { email: acct.email },
      update: {
        passwordHash,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: now,
        isDemoData: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      create: {
        email: acct.email,
        passwordHash,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: now,
        isDemoData: true,
      },
    });

    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {
        firstName: acct.firstName,
        lastName: acct.lastName,
        displayName: `STAGING ${acct.firstName} ${acct.lastName}`,
        jobTitle: acct.jobTitle,
      },
      create: {
        userId: user.id,
        firstName: acct.firstName,
        lastName: acct.lastName,
        displayName: `STAGING ${acct.firstName} ${acct.lastName}`,
        jobTitle: acct.jobTitle,
      },
    });

    for (const roleCode of acct.platformRoles) {
      const role = await prisma.role.findUniqueOrThrow({ where: { code: roleCode } });
      await prisma.platformRoleAssignment.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: { revokedAt: null },
        create: { userId: user.id, roleId: role.id },
      });
    }

    if (acct.orgId) {
      const orgExists = await prisma.organization.findUnique({
        where: { id: acct.orgId },
        select: { id: true },
      });
      if (!orgExists) {
        console.warn(
          `[staging-accounts] WARNING: Organization ${acct.orgId} not found. Run reference/demo seed on staging first.`,
        );
        continue;
      }
      const membership = await prisma.organizationMembership.upsert({
        where: { organizationId_userId: { organizationId: acct.orgId, userId: user.id } },
        update: { status: MembershipStatus.ACTIVE, isDefault: true, removedAt: null },
        create: {
          organizationId: acct.orgId,
          userId: user.id,
          status: MembershipStatus.ACTIVE,
          isDefault: true,
          joinedAt: now,
        },
      });
      for (const roleCode of acct.orgRoles) {
        const role = await prisma.role.findUniqueOrThrow({ where: { code: roleCode } });
        await prisma.membershipRole.upsert({
          where: { membershipId_roleId: { membershipId: membership.id, roleId: role.id } },
          update: {},
          create: { membershipId: membership.id, roleId: role.id },
        });
      }
    }

    console.log(`[staging-accounts] Ready: ${acct.email}`);
  }

  console.log('[staging-accounts] All synthetic staging accounts configured (no passwords printed).');
}

main()
  .catch((error) => {
    console.error('[staging-accounts] Failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
