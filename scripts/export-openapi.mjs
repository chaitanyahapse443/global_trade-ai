// Exports the actual OpenAPI v3 JSON spec and endpoint inventory directly from
// the compiled NestJS application (uses local DATABASE_URL; no external calls).
import 'reflect-metadata';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve('apps/api/package.json'));
const { NestFactory } = require('@nestjs/core');
const { ExpressAdapter } = require('@nestjs/platform-express');
const { DocumentBuilder, SwaggerModule } = require('@nestjs/swagger');
const { AppModule } = require('./dist/app.module.js');
const { configureApplication } = require('./dist/app.setup.js');

process.env.SWAGGER_ENABLED = 'true';
process.env.LOG_LEVEL = 'silent';

const app = await NestFactory.create(AppModule, new ExpressAdapter(), { logger: false });
configureApplication(app);

const openApiConfig = new DocumentBuilder()
  .setTitle('NBK GlobalTrade.ai Core API')
  .setDescription(
    'Phase 2 core backend API (auth, RBAC, users, organizations, business verification, product catalog). Generated directly from the running NestJS OpenAPI metadata.',
  )
  .setVersion('0.2.0')
  .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'bearer-jwt')
  .addApiKey(
    { type: 'apiKey', name: 'X-Organization-Id', in: 'header' },
    'organization-context',
  )
  .build();

const document = SwaggerModule.createDocument(app, openApiConfig);
const outJson = path.resolve('docs/api/openapi.v1.json');
fs.writeFileSync(outJson, JSON.stringify(document, null, 2) + '\n', 'utf8');

const rows = [];
for (const [routePath, methods] of Object.entries(document.paths ?? {}).sort()) {
  for (const [method, meta] of Object.entries(methods)) {
    const tag = meta.tags?.[0] ?? 'General';
    const secured = Array.isArray(meta.security) && meta.security.length > 0 ? 'Bearer JWT' : 'Public';
    const summary = (meta.summary ?? '').replace(/\|/g, '\\|');
    rows.push(`| \`${method.toUpperCase()}\` | \`${routePath}\` | ${tag} | ${secured} | ${summary} |`);
  }
}

const md = [
  '# Implemented Endpoint Inventory (Phase 2 — Generated from OpenAPI)',
  '',
  `- **Source:** [\`openapi.v1.json\`](openapi.v1.json) (generated directly from compiled \`apps/api\`)`,
  `- **OpenAPI Paths:** ${Object.keys(document.paths ?? {}).length}`,
  `- **Total Operations:** ${rows.length}`,
  '- **Baseline Commit:** `5234e07809d788ec987fe57d189f3c06417af98b`',
  '',
  '## Implemented (Live in Phase 2)',
  '',
  '| Method | Path | Tag | Auth | Summary |',
  '| --- | --- | --- | --- | --- |',
  ...rows,
  '',
  '## Pending (NOT Implemented Yet)',
  '',
  '| Area | Owner | Proposed Prefix / Endpoints |',
  '| --- | --- | --- |',
  '| Full S3 presigned upload/download API | Member 1 (Phase 3) | `POST /api/v1/files/presign-upload`, download endpoints |',
  '| Notifications delivery & read API | Member 1 (Phase 3) | `GET /api/v1/notifications` |',
  '| Audit-log query API | Member 1 (Phase 3) | `GET /api/v1/organizations/:id/audit-logs` |',
  '| Scoped internal AI enrichment endpoints | Member 1 / Member 2 | `/api/v1/internal/ai/*` |',
  '| Agentic AI, HS finder, market intel, risk, negotiation | Member 2 | `services/intelligence/` |',
  '| RFQs, quotes, orders, docs, compliance, logistics, payments | Member 3 | `/api/v1/trade/*` |',
  '',
].join('\n');

fs.writeFileSync(path.resolve('docs/api/ENDPOINT_INVENTORY.md'), md, 'utf8');
console.log(`Exported ${Object.keys(document.paths ?? {}).length} paths / ${rows.length} operations.`);

await app.close();
