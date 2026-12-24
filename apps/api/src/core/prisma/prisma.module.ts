import { Global, Module } from '@nestjs/common';
import { StructuredLoggerService } from '../../common/logging/structured-logger.service';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [
    {
      provide: StructuredLoggerService,
      useFactory: () => new StructuredLoggerService(),
    },
    PrismaService,
  ],
  exports: [StructuredLoggerService, PrismaService],
})
export class CoreDatabaseModule {}
