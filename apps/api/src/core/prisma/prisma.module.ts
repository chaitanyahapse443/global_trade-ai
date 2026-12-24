import { Global, Module } from '@nestjs/common';
import { StructuredLoggerService } from '../../common/logging/structured-logger.service';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [
    {
      provide: StructuredLoggerService,
      useFactory: () => new StructuredLoggerService(),
    },
    PrismaService,
    AuditService,
  ],
  exports: [StructuredLoggerService, PrismaService, AuditService],
})
export class CoreDatabaseModule {}
