import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { StructuredLoggerService } from '../../common/logging/structured-logger.service';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(private readonly logger: StructuredLoggerService) {
    super({
      log:
        process.env.NODE_ENV === 'development'
          ? [
              { emit: 'event', level: 'warn' },
              { emit: 'event', level: 'error' },
            ]
          : [{ emit: 'event', level: 'error' }],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Database connection pool initialized', 'PrismaService');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Database connection pool closed', 'PrismaService');
  }

  async checkDatabaseConnectivity(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      await this.$queryRaw`SELECT 1 AS ok`;
      return { ok: true, latencyMs: Date.now() - start };
    } catch (error) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        error: error instanceof Error ? error.message : 'Database check failed',
      };
    }
  }

  async checkPgVectorExtension(): Promise<{ ok: boolean; version?: string; error?: string }> {
    try {
      const rows = await this.$queryRaw<Array<{ extversion: string }>>`
        SELECT extversion FROM pg_extension WHERE extname = 'vector' LIMIT 1
      `;
      if (rows.length === 0) {
        return { ok: false, error: 'pgvector extension is not installed' };
      }
      return { ok: true, version: rows[0].extversion };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'pgvector check failed',
      };
    }
  }
}
