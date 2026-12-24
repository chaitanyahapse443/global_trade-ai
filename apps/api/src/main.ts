import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApplication } from './app.setup';
import { StructuredLoggerService } from './common/logging/structured-logger.service';

async function bootstrap(): Promise<void> {
  const bootstrapLogger = new StructuredLoggerService();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(), {
    logger: bootstrapLogger,
    bufferLogs: false,
  });

  const { port, host, globalPrefix, swaggerEnabled, swaggerPath } = configureApplication(app);

  await app.listen(port, host);
  bootstrapLogger.log(
    `API listening at http://${host}:${port}/${globalPrefix}` +
      (swaggerEnabled ? ` (Swagger: http://${host}:${port}/${swaggerPath})` : ''),
    'Bootstrap',
  );
}

bootstrap().catch((error) => {
  console.error('Fatal API startup error:', error);
  process.exit(1);
});
