import { ForbiddenException, INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { json, NextFunction, Response, urlencoded } from 'express';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { StructuredLoggerService } from './common/logging/structured-logger.service';
import { RequestWithId } from './common/middleware/request-id.middleware';

export interface ConfiguredAppMetadata {
  port: number;
  host: string;
  globalPrefix: string;
  swaggerEnabled: boolean;
  swaggerPath: string;
}

export function configureApplication(app: INestApplication): ConfiguredAppMetadata {
  const config = app.get(ConfigService);
  const logger = app.get(StructuredLoggerService);

  const globalPrefix = config.get<string>('API_GLOBAL_PREFIX', 'api/v1');
  const port = config.get<number>('API_PORT', 3000);
  const host = config.get<string>('API_HOST', '127.0.0.1');
  const swaggerEnabled = config.get<boolean>('SWAGGER_ENABLED', true);
  const swaggerPath = config.get<string>('SWAGGER_PATH', 'api/docs');
  const allowedOrigins = config.get<string[]>('CORS_ALLOWED_ORIGINS', []);
  const bodyLimit = config.get<string>('HTTP_BODY_LIMIT', '1mb');
  const trustProxy = config.get<boolean | number>('TRUST_PROXY', false);

  if (trustProxy !== false) {
    app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
  }

  app.useLogger(logger);
  app.setGlobalPrefix(globalPrefix);
  app.enableShutdownHooks();

  app.use(cookieParser());
  app.use(json({ limit: bodyLimit }));
  app.use(urlencoded({ extended: true, limit: bodyLimit }));

  app.use(
    helmet({
      contentSecurityPolicy: swaggerEnabled ? false : undefined,
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new ForbiddenException('Origin is not allowed by CORS policy.'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-Id',
      'Idempotency-Key',
      'X-Organization-Id',
    ],
    exposedHeaders: ['X-Request-Id'],
  });

  app.use((req: RequestWithId, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      logger.raw.info(
        {
          requestId: req.requestId,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - start,
        },
        'http_request',
      );
    });
    next();
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter(logger));

  if (swaggerEnabled) {
    const openApiConfig = new DocumentBuilder()
      .setTitle('NBK GlobalTrade.ai Core API')
      .setDescription(
        'Phase 2 core backend API for NBK GlobalTrade.ai (auth, RBAC, users, organizations, business verification, and product catalog). AI services (Member 2) and trade modules (Member 3) remain boundary contracts.',
      )
      .setVersion(config.get<string>('APP_VERSION', '0.1.0'))
      .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'bearer-jwt')
      .addApiKey(
        { type: 'apiKey', name: 'X-Organization-Id', in: 'header' },
        'organization-context',
      )
      .build();

    const document = SwaggerModule.createDocument(app, openApiConfig);
    SwaggerModule.setup(swaggerPath, app, document, {
      swaggerOptions: { persistAuthorization: false },
    });
  }

  return { port, host, globalPrefix, swaggerEnabled, swaggerPath };
}
