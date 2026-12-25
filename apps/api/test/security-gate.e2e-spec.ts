import { INestApplication, ServiceUnavailableException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApplication } from '../src/app.setup';
import { generateOpaqueToken, sha256Hex } from '../src/common/utils/crypto.util';
import { PrismaService } from '../src/core/prisma/prisma.service';
import { EMAIL_SENDER_PORT, EmailSenderPort } from '../src/integrations/email/email.port';

/**
 * Phase 2 Final Quality Gate — dedicated tests for:
 * 1. Real HTTP 429 rate limiting (DEFAULT unmodified limits & guards!)
 * 2. Cookie-based refresh CSRF defenses (Origin / Sec-Fetch-Site)
 * 3. Concurrent refresh token rotation & reuse detection
 * 4. Concurrent final ORG_OWNER removal protection (FOR UPDATE lock)
 * 5. Concurrent email verification / invitation token replay
 * 6. SMTP delivery failure safety (does NOT invalidate prior usable recovery token)
 */
describe('Phase 2 Security Gate (rate limit, CSRF, concurrency, SMTP failure)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const sentEmails: Array<{ to: string; text: string }> = [];
  let shouldFailEmail = false;

  const controllableEmailSender: EmailSenderPort = {
    async send(msg) {
      if (shouldFailEmail) {
        throw new ServiceUnavailableException('Email delivery service is currently unavailable.');
      }
      sentEmails.push({ to: msg.to, text: msg.text });
      return { messageId: `mock-${Date.now()}`, accepted: [msg.to] };
    },
  };

  const runId = Date.now();
  const strongPassword = 'Gate!StrongPass2026#9';

  const extractToken = (recipient: string, label: string): string => {
    const match = [...sentEmails]
      .reverse()
      .find((m) => m.to.toLowerCase() === recipient.toLowerCase());
    if (!match) throw new Error(`No email captured for ${recipient}`);
    const found = match.text.match(new RegExp(`${label}:\\s*([A-Za-z0-9_-]+)`));
    if (!found?.[1]) throw new Error(`No "${label}" found for ${recipient}`);
    return found[1];
  };

  beforeAll(async () => {
    process.env.SWAGGER_ENABLED = 'false';
    process.env.LOG_LEVEL = 'silent';
    process.env.ARGON2_MEMORY_COST_KIB = '8192';
    process.env.ARGON2_TIME_COST = '1';
    process.env.CORS_ALLOWED_ORIGINS = 'http://localhost:3001';
    process.env.APP_PUBLIC_WEB_URL = 'http://localhost:3001';
    process.env.JWT_ACCESS_SECRET = 'security_gate_test_secret_at_least_32_characters_98765';
    // Keep DEFAULT THROTTLE limits (do NOT raise THROTTLE_DEFAULT_LIMIT!)
    delete process.env.THROTTLE_DEFAULT_LIMIT;
    delete process.env.THROTTLE_DEFAULT_TTL_MS;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(EMAIL_SENDER_PORT)
      .useValue(controllableEmailSender)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApplication(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('enforces real HTTP 429 rate limiting on /auth/forgot-password (limit=5/min)', async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email: `ratelimit-${i}@example.test` });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 5).every((s) => s === 202)).toBe(true);
    expect(statuses[5]).toBe(429);
  });

  it('protects cookie refresh against CSRF and verifies concurrent refresh rotation', async () => {
    const email = `csrf.${runId}@gate.example.test`;
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: strongPassword, firstName: 'Csrf', lastName: 'User' })
      .expect(202);

    const vToken = extractToken(email, 'Verification token');
    // Test concurrent email verification replay: exactly 1 succeeds, 1 fails
    const [v1, v2] = await Promise.all([
      request(app.getHttpServer()).post('/api/v1/auth/verify-email').send({ token: vToken }),
      request(app.getHttpServer()).post('/api/v1/auth/verify-email').send({ token: vToken }),
    ]);
    expect([v1.status, v2.status].sort()).toEqual([200, 400]);

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: strongPassword })
      .expect(200);

    const setCookies = login.headers['set-cookie'] as unknown as string[];
    expect(setCookies?.length).toBeGreaterThan(0);
    const cookieHeader = setCookies[0].split(';')[0];
    expect(setCookies[0]).toMatch(/HttpOnly/i);
    expect(setCookies[0]).toMatch(/SameSite=Lax/i);
    expect(setCookies[0]).toMatch(/Path=\/api\/v1\/auth/i);
    // Host-only cookie: MUST NOT include a Domain attribute
    expect(setCookies[0]).not.toMatch(/Domain=/i);

    // Cross-origin cookie refresh rejected (403)
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader)
      .set('Origin', 'https://attacker.example.com')
      .send({})
      .expect(403);

    // Missing Origin on cookie refresh rejected (403)
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader)
      .send({})
      .expect(403);

    // Sec-Fetch-Site: cross-site rejected (403)
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader)
      .set('Origin', 'http://localhost:3001')
      .set('Sec-Fetch-Site', 'cross-site')
      .send({})
      .expect(403);

    // Mobile JSON-body refresh works WITHOUT Origin header (native clients don't send Origin)
    const rotated = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookieHeader)
      .set('Origin', 'http://localhost:3001')
      .send({})
      .expect(200);
    const rotatedRefresh = rotated.body.tokens.refreshToken as string;

    const mobileRotated = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rotatedRefresh })
      .expect(200);
    const mobileNextRefresh = mobileRotated.body.tokens.refreshToken as string;

    // Concurrent refresh rotation race: 1 wins (200), 1 triggers reuse detection (401)
    const [r1, r2] = await Promise.all([
      request(app.getHttpServer()).post('/api/v1/auth/refresh').send({ refreshToken: mobileNextRefresh }),
      request(app.getHttpServer()).post('/api/v1/auth/refresh').send({ refreshToken: mobileNextRefresh }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([200, 401]);

    // Session family revoked after concurrent reuse detection
    const winningRefresh = (r1.status === 200 ? r1 : r2).body.tokens.refreshToken as string;
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: winningRefresh })
      .expect(401);
  });

  it('prevents concurrent dual-owner removal from leaving zero ORG_OWNER members', async () => {
    const email1 = `owner1.${runId}@gate.example.test`;
    const email2 = `owner2.${runId}@gate.example.test`;

    for (const [email, first] of [
      [email1, 'OwnerOne'],
      [email2, 'OwnerTwo'],
    ] as const) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email, password: strongPassword, firstName: first, lastName: 'Test' })
        .expect(202);
      await request(app.getHttpServer())
        .post('/api/v1/auth/verify-email')
        .send({ token: extractToken(email, 'Verification token') })
        .expect(200);
    }

    const login1 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: email1, password: strongPassword })
      .expect(200);
    const login2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: email2, password: strongPassword })
      .expect(200);

    const org = await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${login1.body.tokens.accessToken}`)
      .send({ legalName: 'Dual Owner Race Org', primaryCountryCode: 'IN', isSupplier: true })
      .expect(201);
    const orgId = org.body.id as string;

    // Invite owner2 as ORG_OWNER & test concurrent invitation acceptance replay
    await request(app.getHttpServer())
      .post(`/api/v1/organizations/${orgId}/invitations`)
      .set('Authorization', `Bearer ${login1.body.tokens.accessToken}`)
      .send({ email: email2, roleCode: 'ORG_OWNER' })
      .expect(201);

    const inviteToken = extractToken(email2, 'Invitation token');
    const [acc1, acc2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/organizations/invitations/accept')
        .set('Authorization', `Bearer ${login2.body.tokens.accessToken}`)
        .send({ token: inviteToken }),
      request(app.getHttpServer())
        .post('/api/v1/organizations/invitations/accept')
        .set('Authorization', `Bearer ${login2.body.tokens.accessToken}`)
        .send({ token: inviteToken }),
    ]);
    const inviteStatuses = [acc1.status, acc2.status].sort();
    expect(inviteStatuses[0]).toBe(200);
    expect([400, 409]).toContain(inviteStatuses[1]);

    const members = await request(app.getHttpServer())
      .get(`/api/v1/organizations/${orgId}/members`)
      .set('Authorization', `Bearer ${login1.body.tokens.accessToken}`)
      .expect(200);
    expect(members.body.length).toBe(2);

    const m1 = members.body[0].membershipId as string;
    const m2 = members.body[1].membershipId as string;

    // Simultaneous removal of both owners: FOR UPDATE row lock ensures 1 succeeds (200), 1 fails (409)!
    const [del1, del2] = await Promise.all([
      request(app.getHttpServer())
        .delete(`/api/v1/organizations/${orgId}/members/${m1}`)
        .set('Authorization', `Bearer ${login1.body.tokens.accessToken}`),
      request(app.getHttpServer())
        .delete(`/api/v1/organizations/${orgId}/members/${m2}`)
        .set('Authorization', `Bearer ${login2.body.tokens.accessToken}`),
    ]);
    expect([del1.status, del2.status].sort()).toEqual([200, 409]);

    const remainingOwners = await prisma.organizationMembership.count({
      where: {
        organizationId: orgId,
        status: 'ACTIVE',
        roles: { some: { role: { code: 'ORG_OWNER' } } },
      },
    });
    expect(remainingOwners).toBe(1);
  });

  it('preserves prior usable reset token when SMTP delivery fails', async () => {
    const email = `smtpfail.${runId}@gate.example.test`;
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: strongPassword, firstName: 'Smtp', lastName: 'Fail' })
      .expect(202);
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token: extractToken(email, 'Verification token') })
      .expect(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const existingRawToken = generateOpaqueToken(32);
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256Hex(existingRawToken),
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    // Simulate SMTP outage during a new resend/reset request (use resend-verification? No, user is verified; call direct service or new DB state!)
    // Use AuthService directly here so we don't hit the /forgot-password 5/min throttle already exhausted in test 1!
    const { AuthService } = await import('../src/modules/auth/auth.service');
    const authService = app.get(AuthService);

    shouldFailEmail = true;
    try {
      await expect(authService.forgotPassword(email, {})).rejects.toThrow(
        ServiceUnavailableException,
      );
    } finally {
      shouldFailEmail = false;
    }

    // Prior usable reset token MUST still be unconsumed & usable!
    const stillValid = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256Hex(existingRawToken) },
      select: { consumedAt: true },
    });
    expect(stillValid?.consumedAt).toBeNull();

    // Confirm user can actually reset password with the preserved prior token
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: existingRawToken, newPassword: 'Recovered!Pass2027#Ok' })
      .expect(200);
  });
});
