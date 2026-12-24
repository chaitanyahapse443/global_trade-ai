import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { AuditActorType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEventInput {
  organizationId?: string | null;
  actorUserId?: string | null;
  actorType?: AuditActorType;
  actorService?: string | null;
  requestId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeState?: Prisma.InputJsonValue | null;
  afterState?: Prisma.InputJsonValue | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export type DbClient = PrismaService | Prisma.TransactionClient;

/**
 * Append-only audit persistence service for security-sensitive actions.
 * Phase 3 can extend this with streaming exports and query APIs without
 * modifying Phase 2 callers.
 */
@Injectable()
export class AuditService implements OnModuleDestroy {
  constructor(private readonly prisma: PrismaService) {}

  onModuleDestroy(): void {
    // Lifecycle managed by PrismaService
  }

  async record(input: AuditEventInput, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    await client.auditLog.create({
      data: {
        organizationId: input.organizationId ?? null,
        actorUserId: input.actorUserId ?? null,
        actorType: input.actorType ?? AuditActorType.USER,
        actorService: input.actorService ?? null,
        requestId: input.requestId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        beforeState: input.beforeState ?? Prisma.DbNull,
        afterState: input.afterState ?? Prisma.DbNull,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent?.slice(0, 512) ?? null,
      },
    });
  }
}
