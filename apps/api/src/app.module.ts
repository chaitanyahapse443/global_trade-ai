import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { validateEnv } from './core/config/env.schema';
import { HealthModule } from './core/health/health.module';
import { CoreDatabaseModule } from './core/prisma/prisma.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { TradeBoundaryModule } from './trade/trade.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnv,
    }),
    CoreDatabaseModule,
    HealthModule,
    IntegrationsModule,
    TradeBoundaryModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('{*path}');
  }
}
