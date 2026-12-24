import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BankVerificationStatus,
  MembershipStatus,
  VerificationDecision,
  VerificationStatus,
} from '@prisma/client';
import { AuthenticatedUser } from '../../common/auth/auth.types';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { RequestMeta } from '../auth/auth.service';
import {
  AttachVerificationDocumentDto,
  CreateBankReferenceDto,
  CreateVerificationDto,
  ReviewVerificationDto,
} from './dto/verifications.dto';

const ALLOWED_TRANSITIONS: Record<VerificationStatus, VerificationStatus[]> = {
  NOT_STARTED: [VerificationStatus.DRAFT],
  DRAFT: [VerificationStatus.SUBMITTED],
  SUBMITTED: [
    VerificationStatus.UNDER_REVIEW,
    VerificationStatus.VERIFIED,
    VerificationStatus.REJECTED,
    VerificationStatus.NEEDS_MORE_INFO,
  ],
  UNDER_REVIEW: [
    VerificationStatus.VERIFIED,
    VerificationStatus.REJECTED,
    VerificationStatus.NEEDS_MORE_INFO,
  ],
  NEEDS_MORE_INFO: [VerificationStatus.SUBMITTED],
  VERIFIED: [VerificationStatus.REVOKED, VerificationStatus.EXPIRED],
  REJECTED: [VerificationStatus.DRAFT],
  EXPIRED: [VerificationStatus.DRAFT],
  REVOKED: [],
};

function decisionToStatus(decision: VerificationDecision): VerificationStatus {
  switch (decision) {
    case VerificationDecision.APPROVED:
      return VerificationStatus.VERIFIED;
    case VerificationDecision.REJECTED:
      return VerificationStatus.REJECTED;
    case VerificationDecision.NEEDS_MORE_INFO:
      return VerificationStatus.NEEDS_MORE_INFO;
    case VerificationDecision.ESCALATED:
      return VerificationStatus.UNDER_REVIEW;
    case VerificationDecision.REVOKED:
      return VerificationStatus.REVOKED;
  }
}

@Injectable()
export class VerificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async createDraft(
    organizationId: string,
    actor: AuthenticatedUser,
    dto: CreateVerificationDto,
    meta: RequestMeta,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.businessVerification.create({
        data: {
          organizationId,
          verificationType: dto.verificationType,
          status: VerificationStatus.DRAFT,
          notes: dto.notes ?? null,
        },
      });
      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'verification.draft_created',
          entityType: 'business_verification',
          entityId: created.id,
          afterState: { verificationType: created.verificationType, status: created.status },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );
      return created;
    });
  }

  async listForOrg(organizationId: string) {
    return this.prisma.businessVerification.findMany({
      where: { organizationId },
      include: {
        documents: true,
        reviews: {
          orderBy: { reviewedAt: 'desc' },
          select: {
            id: true,
            decision: true,
            rationale: true,
            reviewedAt: true,
            reviewerUserId: true,
          },
        },
        bankReferences: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getForOrg(organizationId: string, verificationId: string) {
    const verification = await this.prisma.businessVerification.findFirst({
      where: { id: verificationId, organizationId },
      include: {
        documents: true,
        reviews: { orderBy: { reviewedAt: 'desc' } },
        bankReferences: true,
      },
    });
    if (!verification) throw new NotFoundException('Verification application not found.');
    return verification;
  }

  async attachDocument(
    organizationId: string,
    verificationId: string,
    dto: AttachVerificationDocumentDto,
  ) {
    const verification = await this.prisma.businessVerification.findFirst({
      where: { id: verificationId, organizationId },
      select: { id: true, status: true },
    });
    if (!verification) throw new NotFoundException('Verification application not found.');

    if (
      verification.status !== VerificationStatus.DRAFT &&
      verification.status !== VerificationStatus.NEEDS_MORE_INFO
    ) {
      throw new ConflictException('Documents can only be modified in DRAFT or NEEDS_MORE_INFO status.');
    }

    const file = await this.prisma.fileAsset.findFirst({
      where: { id: dto.fileAssetId, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!file) {
      throw new ForbiddenException('File asset does not belong to this organization.');
    }

    return this.prisma.verificationDocument.create({
      data: {
        verificationId,
        organizationId,
        fileAssetId: dto.fileAssetId,
        documentType: dto.documentType,
        documentNumber: dto.documentNumber ?? null,
        issuedBy: dto.issuedBy ?? null,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async submit(
    organizationId: string,
    verificationId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const verification = await tx.businessVerification.findFirst({
        where: { id: verificationId, organizationId },
      });
      if (!verification) throw new NotFoundException('Verification application not found.');

      this.assertTransition(verification.status, VerificationStatus.SUBMITTED);

      const updated = await tx.businessVerification.update({
        where: { id: verification.id },
        data: { status: VerificationStatus.SUBMITTED, submittedAt: new Date() },
      });

      await tx.organization.update({
        where: { id: organizationId },
        data: { verificationStatus: VerificationStatus.SUBMITTED },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'verification.submitted',
          entityType: 'business_verification',
          entityId: verification.id,
          beforeState: { status: verification.status },
          afterState: { status: updated.status },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return updated;
    });
  }

  async createBankReference(
    organizationId: string,
    actor: AuthenticatedUser,
    dto: CreateBankReferenceDto,
    meta: RequestMeta,
  ) {
    // Never simulate real bank verification or store raw bank credentials.
    if (dto.verificationId) {
      const v = await this.prisma.businessVerification.findFirst({
        where: { id: dto.verificationId, organizationId },
        select: { id: true },
      });
      if (!v) throw new NotFoundException('Verification application not found.');
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.bankVerificationReference.create({
        data: {
          organizationId,
          verificationId: dto.verificationId ?? null,
          providerName: dto.providerName.trim(),
          providerReferenceId: dto.providerReferenceId.trim(),
          accountHolderName: dto.accountHolderName.trim(),
          bankName: dto.bankName?.trim() ?? null,
          countryCode: dto.countryCode,
          currencyCode: dto.currencyCode,
          accountLast4: dto.accountLast4 ?? null,
          verificationStatus: BankVerificationStatus.PENDING_PROVIDER,
        },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'verification.bank_reference_added',
          entityType: 'bank_verification_reference',
          entityId: created.id,
          afterState: {
            providerName: created.providerName,
            verificationStatus: created.verificationStatus,
          },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return created;
    });
  }

  async listAdminQueue(status?: VerificationStatus) {
    return this.prisma.businessVerification.findMany({
      where: {
        status: status
          ? status
          : { in: [VerificationStatus.SUBMITTED, VerificationStatus.UNDER_REVIEW] },
      },
      include: {
        organization: {
          select: { id: true, legalName: true, primaryCountryCode: true, verificationStatus: true },
        },
        documents: true,
        reviews: { orderBy: { reviewedAt: 'desc' } },
      },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async review(
    verificationId: string,
    reviewer: AuthenticatedUser,
    dto: ReviewVerificationDto,
    meta: RequestMeta,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const verification = await tx.businessVerification.findUnique({
        where: { id: verificationId },
      });
      if (!verification) throw new NotFoundException('Verification application not found.');

      // Prevent self-approval by any member of the organization being reviewed
      const selfMembership = await tx.organizationMembership.findUnique({
        where: {
          organizationId_userId: {
            organizationId: verification.organizationId,
            userId: reviewer.id,
          },
        },
        select: { status: true },
      });
      if (selfMembership && selfMembership.status === MembershipStatus.ACTIVE) {
        throw new ForbiddenException(
          'You cannot review or approve a verification application for your own organization.',
        );
      }

      const nextStatus = dto.targetStatus ?? decisionToStatus(dto.decision);
      this.assertTransition(verification.status, nextStatus);

      const now = new Date();
      const reviewRecord = await tx.verificationReview.create({
        data: {
          verificationId: verification.id,
          reviewerUserId: reviewer.id,
          decision: dto.decision,
          rationale: dto.rationale ?? null,
          reviewedAt: now,
        },
      });

      const updated = await tx.businessVerification.update({
        where: { id: verification.id },
        data: {
          status: nextStatus,
          reviewedAt: now,
        },
      });

      await tx.organization.update({
        where: { id: verification.organizationId },
        data: {
          verificationStatus: nextStatus,
          ...(nextStatus === VerificationStatus.VERIFIED ? { verifiedAt: now } : {}),
        },
      });

      await this.audit.record(
        {
          organizationId: verification.organizationId,
          actorUserId: reviewer.id,
          action: 'verification.reviewed',
          entityType: 'business_verification',
          entityId: verification.id,
          beforeState: { status: verification.status },
          afterState: { status: nextStatus, decision: dto.decision },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return { verification: updated, review: reviewRecord };
    });
  }

  private assertTransition(from: VerificationStatus, to: VerificationStatus): void {
    const allowed = ALLOWED_TRANSITIONS[from] ?? [];
    if (!allowed.includes(to)) {
      throw new BadRequestException(
        `Invalid verification status transition from ${from} to ${to}.`,
      );
    }
  }
}
