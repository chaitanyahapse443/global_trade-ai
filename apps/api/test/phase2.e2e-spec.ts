import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserStatus } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApplication } from '../src/app.setup';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { generateOpaqueToken, sha256Hex } from '../src/common/utils/crypto.util';
import { DEMO_FIXTURE_IDS } from '@nbk/contracts';

const MAILPIT_API = 'http://127.0.0.1:8025/api/v1';

async function fetchLatestMailToken(recipient: string, label: string): Promise<string> {
  const res = await fetch(`${MAILPIT_API}/messages?limit=50`);
  if (!res.ok) throw new Error(`Mailpit API failed: ${res.status}`);
  const list = (await res.json()) as { messages: Array<{ ID: string; To: Array<{ Address: string }> }> };
  const match = list.messages.find((m) =>
    m.To.some((t) => t.Address.toLowerCase() === recipient.toLowerCase()),
  );
  if (!match) throw new Error(`No Mailpit message found for ${recipient}`);
  const msgRes = await fetch(`${MAILPIT_API}/message/${match.ID}`);
  const msg = (await msgRes.json()) as { Text: string };
  const regex = new RegExp(`${label}:\\s*([A-Za-z0-9_-]+)`);
  const found = msg.Text.match(regex);
  if (!found?.[1]) {
    throw new Error(`Token label "${label}" not found in email body for ${recipient}`);
  }
  return found[1];
}

describe('NBK GlobalTrade.ai Phase 2 Core Backend (e2e + negative security)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const runId = Date.now();
  const aliceEmail = `alice.${runId}@phase2-e2e.example.test`;
  const bobEmail = `bob.${runId}@phase2-e2e.example.test`;
  const reviewerEmail = `reviewer.${runId}@phase2-e2e.example.test`;
  const strongPassword = 'Strong!Pass2026#Secure';
  const rotatedPassword = 'NewStrong!Pass2027#Ok';

  let aliceAccess = '';
  let aliceRefresh = '';
  let bobAccess = '';
  let reviewerAccess = '';
  let aliceOrgId = '';
  let bobOrgId = '';
  let aliceMembershipId = '';
  let bobMembershipId = '';
  let verificationId = '';
  let productId = '';
  let hsCandidateId = '';
  let aliceFileId = '';
  let bobFileId = '';

  beforeAll(async () => {
    process.env.SWAGGER_ENABLED = 'true';
    process.env.LOG_LEVEL = 'silent';
    process.env.ARGON2_MEMORY_COST_KIB = '8192';
    process.env.ARGON2_TIME_COST = '1';
    process.env.THROTTLE_DEFAULT_LIMIT = '1000';
    process.env.JWT_ACCESS_SECRET =
      process.env.JWT_ACCESS_SECRET ??
      'phase2_e2e_test_secret_at_least_32_characters_long_012345';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApplication(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  // ---- Authentication ----
  it('registers Alice, sends real Mailpit email, verifies token, rejects reuse', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: aliceEmail,
        password: strongPassword,
        firstName: 'Alice',
        lastName: 'Tester',
      })
      .expect(202);
    expect(res.body.message).toMatch(/eligible/i);

    // Duplicate registration returns same generic message (anti-enumeration)
    const dup = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: aliceEmail,
        password: strongPassword,
        firstName: 'Alice',
        lastName: 'Dup',
      })
      .expect(202);
    expect(dup.body.message).toBe(res.body.message);

    const token = await fetchLatestMailToken(aliceEmail, 'Verification token');
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token })
      .expect(200);

    // Token reuse rejected
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token })
      .expect(400);
  });

  it('rejects expired email verification token', async () => {
    const alice = await prisma.user.findUniqueOrThrow({ where: { email: aliceEmail } });
    const expiredRaw = generateOpaqueToken(32);
    await prisma.emailVerificationToken.create({
      data: {
        userId: alice.id,
        email: aliceEmail,
        tokenHash: sha256Hex(expiredRaw),
        expiresAt: new Date(Date.now() - 60_000),
      },
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token: expiredRaw })
      .expect(400);
  });

  it('rejects invalid credentials and unauthenticated / invalid token requests', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: aliceEmail, password: 'WrongPassword!123' })
      .expect(401);

    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-valid-jwt')
      .expect(401);
  });

  it('logs in Alice, rotates refresh token, and detects refresh reuse (revokes session)', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: aliceEmail, password: strongPassword })
      .expect(200);

    aliceAccess = loginRes.body.tokens.accessToken;
    const oldRefresh = loginRes.body.tokens.refreshToken;
    expect(aliceAccess).toBeDefined();
    expect(oldRefresh).toBeDefined();

    // Rotate
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefresh })
      .expect(200);

    const newRefresh = refreshRes.body.tokens.refreshToken;
    expect(newRefresh).not.toBe(oldRefresh);

    // Re-use OLD refresh token -> MUST detect reuse and revoke entire session family!
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefresh })
      .expect(401);

    // Even the rotated token from the compromised session is now revoked
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: newRefresh })
      .expect(401);

    // Log in fresh for subsequent tests
    const fresh = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: aliceEmail, password: strongPassword })
      .expect(200);
    aliceAccess = fresh.body.tokens.accessToken;
    aliceRefresh = fresh.body.tokens.refreshToken;
    expect(aliceRefresh).toBeDefined();
  });

  it('supports users/me GET & PATCH without mass assignment', async () => {
    const me = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(200);
    expect(me.body.email).toBe(aliceEmail);
    expect(me.body.passwordHash).toBeUndefined();

    // Attempt mass assignment of status -> rejected by ValidationPipe forbidNonWhitelisted
    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ jobTitle: 'Export Lead', status: 'SUSPENDED' })
      .expect(400);

    const updated = await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ jobTitle: 'Export Lead' })
      .expect(200);
    expect(updated.body.profile.jobTitle).toBe('Export Lead');
  });

  it('registers & verifies Bob and a Platform Verifier', async () => {
    for (const [email, first] of [
      [bobEmail, 'Bob'],
      [reviewerEmail, 'Vera'],
    ] as const) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email, password: strongPassword, firstName: first, lastName: 'User' })
        .expect(202);
      const token = await fetchLatestMailToken(email, 'Verification token');
      await request(app.getHttpServer()).post('/api/v1/auth/verify-email').send({ token }).expect(200);
    }

    // Grant PLATFORM_VERIFIER role directly via DB fixture for reviewer
    const reviewerUser = await prisma.user.findUniqueOrThrow({ where: { email: reviewerEmail } });
    const verifierRole = await prisma.role.findUniqueOrThrow({ where: { code: 'PLATFORM_VERIFIER' } });
    await prisma.platformRoleAssignment.create({
      data: { userId: reviewerUser.id, roleId: verifierRole.id },
    });

    const bobLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: bobEmail, password: strongPassword })
      .expect(200);
    bobAccess = bobLogin.body.tokens.accessToken;

    const revLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: reviewerEmail, password: strongPassword })
      .expect(200);
    reviewerAccess = revLogin.body.tokens.accessToken;
  });

  // ---- Organizations, Invitations, Identifiers & Tenant Isolation ----
  it('creates orgs transactionally, enforces tenant isolation & forged header rejection', async () => {
    const aOrg = await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        legalName: 'Alice Exports Pvt Ltd',
        primaryCountryCode: 'IN',
        defaultCurrencyCode: 'USD',
        isBuyer: true,
        isSupplier: true,
      })
      .expect(201);
    aliceOrgId = aOrg.body.id;

    const bOrg = await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${bobAccess}`)
      .send({
        legalName: 'Bob Imports LLC',
        primaryCountryCode: 'US',
        defaultCurrencyCode: 'USD',
        isBuyer: true,
      })
      .expect(201);
    bobOrgId = bOrg.body.id;

    // Cross-tenant read denied
    await request(app.getHttpServer())
      .get(`/api/v1/organizations/${aliceOrgId}`)
      .set('Authorization', `Bearer ${bobAccess}`)
      .expect(403);

    // Mismatched X-Organization-Id header vs URL param rejected
    await request(app.getHttpServer())
      .get(`/api/v1/organizations/${aliceOrgId}`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .set('X-Organization-Id', bobOrgId)
      .expect(400);

    // Valid format GSTIN saved as NOT_STARTED / officiallyVerified=false
    const ident = await request(app.getHttpServer())
      .put(`/api/v1/organizations/${aliceOrgId}/identifiers`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        identifierType: 'GST',
        identifierValue: '29ABCDE1234F1Z5',
        issuingCountryCode: 'IN',
      })
      .expect(200);
    expect(ident.body.verificationStatus).toBe('NOT_STARTED');
    expect(ident.body.officiallyVerified).toBe(false);

    // Invalid GSTIN format rejected
    await request(app.getHttpServer())
      .put(`/api/v1/organizations/${aliceOrgId}/identifiers`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        identifierType: 'GST',
        identifierValue: 'BAD-FORMAT',
        issuingCountryCode: 'IN',
      })
      .expect(400);
  });

  it('prevents removing final ORG_OWNER and blocks platform role escalation inside org', async () => {
    const membersRes = await request(app.getHttpServer())
      .get(`/api/v1/organizations/${aliceOrgId}/members`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(200);
    aliceMembershipId = membersRes.body[0].membershipId;

    // Removing final ORG_OWNER blocked (409)
    await request(app.getHttpServer())
      .delete(`/api/v1/organizations/${aliceOrgId}/members/${aliceMembershipId}`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(409);

    // Attempting to assign PLATFORM_ADMIN inside org blocked (403)
    await request(app.getHttpServer())
      .patch(`/api/v1/organizations/${aliceOrgId}/members/${aliceMembershipId}/roles`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ roleCodes: ['PLATFORM_ADMIN'] })
      .expect(403);

    // Invite Bob as ORG_VIEWER & accept via real Mailpit email token
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/invitations`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ email: bobEmail, roleCode: 'ORG_VIEWER' })
      .expect(201);

    const inviteToken = await fetchLatestMailToken(bobEmail, 'Invitation token');
    const accepted = await request(app.getHttpServer())
      .post('/api/v1/organizations/invitations/accept')
      .set('Authorization', `Bearer ${bobAccess}`)
      .send({ token: inviteToken })
      .expect(200);
    bobMembershipId = accepted.body.membershipId;

    // Bob (ORG_VIEWER) can read org but cannot update it
    await request(app.getHttpServer())
      .get(`/api/v1/organizations/${aliceOrgId}`)
      .set('Authorization', `Bearer ${bobAccess}`)
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/api/v1/organizations/${aliceOrgId}`)
      .set('Authorization', `Bearer ${bobAccess}`)
      .send({ tradeName: 'Hijacked' })
      .expect(403);

    // Alice removes Bob cleanly
    await request(app.getHttpServer())
      .delete(`/api/v1/organizations/${aliceOrgId}/members/${bobMembershipId}`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(200);
  });

  // ---- Business Verification Lifecycle ----
  it('enforces verification transitions, blocks non-reviewer & self-approval', async () => {
    const draft = await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/verifications`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ verificationType: 'BUSINESS_IDENTITY' })
      .expect(201);
    verificationId = draft.body.id;

    // Non-reviewer cannot review
    await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${verificationId}/reviews`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ decision: 'APPROVED' })
      .expect(403);

    // Submit draft -> SUBMITTED
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/verifications/${verificationId}/submit`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(200);

    // Re-submitting already SUBMITTED fails (invalid transition)
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/verifications/${verificationId}/submit`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(400);

    // Platform reviewer moves SUBMITTED -> NEEDS_MORE_INFO -> SUBMITTED -> VERIFIED
    await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${verificationId}/reviews`)
      .set('Authorization', `Bearer ${reviewerAccess}`)
      .send({ decision: 'NEEDS_MORE_INFO', rationale: 'Upload clearer document.' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/verifications/${verificationId}/submit`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(200);

    // Prevent self-approval if reviewer is temporarily added to Alice's org
    const viewerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'ORG_VIEWER' } });
    const reviewerUser = await prisma.user.findUniqueOrThrow({ where: { email: reviewerEmail } });
    const tempMem = await prisma.organizationMembership.create({
      data: {
        organizationId: aliceOrgId,
        userId: reviewerUser.id,
        status: 'ACTIVE',
        roles: { create: { roleId: viewerRole.id } },
      },
    });
    await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${verificationId}/reviews`)
      .set('Authorization', `Bearer ${reviewerAccess}`)
      .send({ decision: 'APPROVED' })
      .expect(403);
    await prisma.organizationMembership.delete({ where: { id: tempMem.id } });

    // Now legitimate independent reviewer approves
    const approved = await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${verificationId}/reviews`)
      .set('Authorization', `Bearer ${reviewerAccess}`)
      .send({ decision: 'APPROVED', rationale: 'Documents reviewed.' })
      .expect(201);
    expect(approved.body.verification.status).toBe('VERIFIED');
  });

  // ---- Product Catalog Lifecycle & Isolation ----
  it('manages product lifecycle, enforces draft isolation, ownership, pricing & HS provenance', async () => {
    // Create FileAssets for Alice & Bob to test cross-tenant attachment rejection
    const aUser = await prisma.user.findUniqueOrThrow({ where: { email: aliceEmail } });
    const bUser = await prisma.user.findUniqueOrThrow({ where: { email: bobEmail } });
    aliceFileId = (
      await prisma.fileAsset.create({
        data: {
          organizationId: aliceOrgId,
          uploadedByUserId: aUser.id,
          bucket: 'nbk-globaltrade-dev',
          objectKey: `e2e/${runId}/alice.jpg`,
          originalFilename: 'alice.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: BigInt(1024),
        },
      })
    ).id;
    bobFileId = (
      await prisma.fileAsset.create({
        data: {
          organizationId: bobOrgId,
          uploadedByUserId: bUser.id,
          bucket: 'nbk-globaltrade-dev',
          objectKey: `e2e/${runId}/bob.jpg`,
          originalFilename: 'bob.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: BigInt(1024),
        },
      })
    ).id;

    const prod = await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        categoryId: DEMO_FIXTURE_IDS.categories.organicCottonFabrics,
        sku: `E2E-SKU-${runId}`,
        name: 'Phase 2 E2E Cotton Canvas',
        countryOfOriginCode: 'IN',
        moqQuantity: '200.0000',
        unitOfMeasureCode: 'MTR',
        currencyCode: 'USD',
        unitPriceMin: '4.0000',
        unitPriceMax: '5.0000',
      })
      .expect(201);
    productId = prod.body.id;

    // Draft is NOT visible on public discovery endpoint
    await request(app.getHttpServer()).get(`/api/v1/products/${productId}`).expect(404);

    // Cross-tenant modification denied
    await request(app.getHttpServer())
      .patch(`/api/v1/organizations/${aliceOrgId}/products/${productId}`)
      .set('Authorization', `Bearer ${bobAccess}`)
      .send({ name: 'Bob Tamper' })
      .expect(403);

    // Attaching Bob's file to Alice's product denied (403)
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products/${productId}/media`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ fileAssetId: bobFileId, mediaType: 'IMAGE' })
      .expect(403);

    // Attaching Alice's own file succeeds
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products/${productId}/media`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ fileAssetId: aliceFileId, mediaType: 'IMAGE', isPrimary: true })
      .expect(201);

    // Overlapping pricing tiers rejected
    await request(app.getHttpServer())
      .put(`/api/v1/organizations/${aliceOrgId}/products/${productId}/pricing-tiers`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        tiers: [
          { minQuantity: '100.0000', maxQuantity: '500.0000', unitPrice: '5.0000', currencyCode: 'USD', incoterm: 'FOB' },
          { minQuantity: '400.0000', maxQuantity: '999.0000', unitPrice: '4.5000', currencyCode: 'USD', incoterm: 'FOB' },
        ],
      })
      .expect(400);

    // Valid tiers accepted
    await request(app.getHttpServer())
      .put(`/api/v1/organizations/${aliceOrgId}/products/${productId}/pricing-tiers`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        tiers: [
          { minQuantity: '200.0000', maxQuantity: '999.0000', unitPrice: '5.0000', currencyCode: 'USD', incoterm: 'FOB' },
          { minQuantity: '1000.0000', maxQuantity: null, unitPrice: '4.0000', currencyCode: 'USD', incoterm: 'FOB' },
        ],
      })
      .expect(200);

    // Ordinary org member MUST NOT spoof AI provenance, modelVersion, or confidence
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products/${productId}/hs-candidates`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        hsCode: '520942',
        source: 'AI_SUGGESTED',
        modelVersion: 'spoofed-v9',
        confidence: '0.9999',
      })
      .expect(400);

    // Legitimate HUMAN HS code candidate starts PENDING
    const cand = await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products/${productId}/hs-candidates`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({
        hsCode: '520942',
        description: 'Manual supplier HS code candidate',
        sourceReference: 'Internal tariff sheet',
      })
      .expect(201);
    hsCandidateId = cand.body.id;
    expect(cand.body.source).toBe('HUMAN');
    expect(cand.body.modelVersion).toBeNull();
    expect(cand.body.confidence).toBeNull();
    expect(cand.body.reviewStatus).toBe('PENDING');

    // Human review approves candidate
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products/${productId}/hs-candidates/${hsCandidateId}/review`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .send({ reviewStatus: 'APPROVED', reviewNotes: 'Verified by catalog owner.' })
      .expect(200);

    // Price filter without currencyCode rejected
    await request(app.getHttpServer()).get('/api/v1/products?minPrice=1.00').expect(400);

    // Publish -> visible publicly
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products/${productId}/publish`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(200);

    const pub = await request(app.getHttpServer())
      .get(`/api/v1/products/${productId}`)
      .expect(200);
    expect(pub.body.hsCode).toBe('520942');
    expect(pub.body.organization.contactEmail).toBeUndefined();

    // Archive -> hidden publicly again
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${aliceOrgId}/products/${productId}/archive`)
      .set('Authorization', `Bearer ${aliceAccess}`)
      .expect(200);
    await request(app.getHttpServer()).get(`/api/v1/products/${productId}`).expect(404);
  });

  // ---- Password Reset, Logout, Suspension ----
  it('supports forgot/reset password via Mailpit, rejects expired reset, and blocks suspended users', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: bobEmail })
      .expect(202);

    const resetToken = await fetchLatestMailToken(bobEmail, 'Reset token');
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword: rotatedPassword })
      .expect(200);

    // Old password rejected; old session revoked
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: bobEmail, password: strongPassword })
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${bobAccess}`)
      .expect(401);

    // Expired reset token rejected
    const bobUser = await prisma.user.findUniqueOrThrow({ where: { email: bobEmail } });
    const expiredReset = generateOpaqueToken(32);
    await prisma.passwordResetToken.create({
      data: {
        userId: bobUser.id,
        tokenHash: sha256Hex(expiredReset),
        expiresAt: new Date(Date.now() - 60_000),
      },
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: expiredReset, newPassword: strongPassword })
      .expect(400);

    // Suspend Bob and confirm access denied immediately
    const bobNewLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: bobEmail, password: rotatedPassword })
      .expect(200);
    const bobNewAccess = bobNewLogin.body.tokens.accessToken;

    await prisma.user.update({
      where: { id: bobUser.id },
      data: { status: UserStatus.SUSPENDED },
    });
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${bobNewAccess}`)
      .expect(403);
  });
});
