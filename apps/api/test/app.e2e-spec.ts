import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApplication } from '../src/app.setup';

describe('NBK GlobalTrade.ai API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ??
      'postgresql://nbk_dev:change_me_local_dev_only@127.0.0.1:5432/nbk_globaltrade?schema=public';
    process.env.SWAGGER_ENABLED = 'true';
    process.env.LOG_LEVEL = 'silent';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/health/live returns 200 and X-Request-Id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .set('X-Request-Id', 'e2e-test-req-0001')
      .expect(200);

    expect(res.headers['x-request-id']).toBe('e2e-test-req-0001');
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('nbk-globaltrade-api');
  });

  it('GET /api/v1/health/ready returns 200 with DB and pgvector up', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);

    expect(res.body.status).toBe('ready');
    expect(res.body.checks.database.status).toBe('up');
    expect(res.body.checks.pgvector.status).toBe('up');
  });

  it('GET /api/docs-json exposes Swagger OpenAPI document', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
    expect(res.body.openapi).toBeDefined();
    expect(res.body.info.title).toBe('NBK GlobalTrade.ai Core API');
  });

  it('GET /api/v1/nonexistent returns standardized error envelope', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nonexistent').expect(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.requestId).toBeDefined();
    expect(res.body.error.timestamp).toBeDefined();
  });
});
