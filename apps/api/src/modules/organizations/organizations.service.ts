import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InvitationStatus,
  MembershipStatus,
  OrganizationStatus,
  RoleScope,
  VerificationStatus,
} from '@prisma/client';
import { AuthenticatedUser } from '../../common/auth/auth.types';
import {
  generateOpaqueToken,
  normalizeEmail,
  sha256Hex,
  slugify,
} from '../../common/utils/crypto.util';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { EMAIL_SENDER_PORT, EmailSenderPort } from '../../integrations/email/email.port';
import { RequestMeta } from '../auth/auth.service';
import {
  CreateAddressDto,
  CreateFactoryDto,
  CreateOrganizationDto,
  InviteMemberDto,
  ReplaceOrgCategoriesDto,
  ReplaceTradeCountriesDto,
  UpdateFactoryDto,
  UpdateMemberRolesDto,
  UpdateOrganizationDto,
  UpsertIdentifierDto,
  UpsertTradeProfileDto,
} from './dto/organizations.dto';
import { validateIdentifierFormat } from './identifier-format.util';

@Injectable()
export class OrganizationsService {
  private readonly invitationTtlSeconds: number;
  private readonly publicWebUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(EMAIL_SENDER_PORT) private readonly emailSender: EmailSenderPort,
    config: ConfigService,
  ) {
    this.invitationTtlSeconds = config.get<number>('ORG_INVITATION_TTL_SECONDS', 604800);
    this.publicWebUrl = config.get<string>('APP_PUBLIC_WEB_URL', 'http://localhost:3001');
  }

  async create(user: AuthenticatedUser, dto: CreateOrganizationDto, meta: RequestMeta) {
    const baseSlug = slugify(dto.tradeName ?? dto.legalName) || 'org';
    const slug = `${baseSlug}-${randomBytes(3).toString('hex')}`;

    return this.prisma.$transaction(async (tx) => {
      const ownerRole = await tx.role.findUnique({ where: { code: 'ORG_OWNER' } });
      if (!ownerRole) {
        throw new BadRequestException('System role ORG_OWNER is not initialized.');
      }

      const org = await tx.organization.create({
        data: {
          legalName: dto.legalName.trim(),
          tradeName: dto.tradeName?.trim() ?? null,
          slug,
          organizationType: dto.organizationType,
          status: OrganizationStatus.ACTIVE,
          primaryCountryCode: dto.primaryCountryCode,
          defaultCurrencyCode: dto.defaultCurrencyCode ?? 'USD',
          websiteUrl: dto.websiteUrl ?? null,
          contactEmail: dto.contactEmail ? normalizeEmail(dto.contactEmail) : null,
          contactPhone: dto.contactPhone ?? null,
          description: dto.description ?? null,
          isBuyer: dto.isBuyer ?? true,
          isSupplier: dto.isSupplier ?? false,
          verificationStatus: VerificationStatus.NOT_STARTED,
        },
      });

      const membership = await tx.organizationMembership.create({
        data: {
          organizationId: org.id,
          userId: user.id,
          status: MembershipStatus.ACTIVE,
          isDefault: true,
          joinedAt: new Date(),
        },
      });

      await tx.membershipRole.create({
        data: {
          membershipId: membership.id,
          roleId: ownerRole.id,
          assignedByUserId: user.id,
        },
      });

      await this.audit.record(
        {
          organizationId: org.id,
          actorUserId: user.id,
          action: 'organization.created',
          entityType: 'organization',
          entityId: org.id,
          afterState: { legalName: org.legalName, isBuyer: org.isBuyer, isSupplier: org.isSupplier },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return org;
    });
  }

  async listMyOrganizations(userId: string) {
    const memberships = await this.prisma.organizationMembership.findMany({
      where: {
        userId,
        status: MembershipStatus.ACTIVE,
        organization: { deletedAt: null, archivedAt: null },
      },
      include: {
        organization: {
          select: {
            id: true,
            legalName: true,
            tradeName: true,
            slug: true,
            organizationType: true,
            status: true,
            primaryCountryCode: true,
            defaultCurrencyCode: true,
            isBuyer: true,
            isSupplier: true,
            verificationStatus: true,
            createdAt: true,
          },
        },
        roles: { select: { role: { select: { code: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return memberships.map((m) => ({
      ...m.organization,
      membershipId: m.id,
      isDefault: m.isDefault,
      roles: m.roles.map((r) => r.role.code),
    }));
  }

  async getById(organizationId: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id: organizationId, deletedAt: null },
      include: {
        addresses: true,
        identifiers: {
          select: {
            id: true,
            identifierType: true,
            identifierValue: true,
            issuingCountryCode: true,
            issuingAuthority: true,
            verificationStatus: true,
            verifiedAt: true,
            expiresAt: true,
            fileAssetId: true,
          },
        },
        tradeProfile: true,
        tradeCountries: true,
        categories: { include: { category: { select: { id: true, code: true, name: true } } } },
        factories: { where: { archivedAt: null } },
      },
    });
    if (!org) {
      throw new NotFoundException('Organization not found.');
    }
    return org;
  }

  async update(
    organizationId: string,
    actor: AuthenticatedUser,
    dto: UpdateOrganizationDto,
    meta: RequestMeta,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.organization.update({
        where: { id: organizationId },
        data: {
          ...(dto.legalName !== undefined ? { legalName: dto.legalName.trim() } : {}),
          ...(dto.tradeName !== undefined ? { tradeName: dto.tradeName.trim() } : {}),
          ...(dto.organizationType !== undefined ? { organizationType: dto.organizationType } : {}),
          ...(dto.defaultCurrencyCode !== undefined
            ? { defaultCurrencyCode: dto.defaultCurrencyCode }
            : {}),
          ...(dto.websiteUrl !== undefined ? { websiteUrl: dto.websiteUrl } : {}),
          ...(dto.contactEmail !== undefined
            ? { contactEmail: normalizeEmail(dto.contactEmail) }
            : {}),
          ...(dto.contactPhone !== undefined ? { contactPhone: dto.contactPhone } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.isBuyer !== undefined ? { isBuyer: dto.isBuyer } : {}),
          ...(dto.isSupplier !== undefined ? { isSupplier: dto.isSupplier } : {}),
        },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'organization.updated',
          entityType: 'organization',
          entityId: organizationId,
          afterState: { updatedFields: Object.keys(dto) },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return updated;
    });
  }

  // ---- Addresses ----
  async addAddress(organizationId: string, dto: CreateAddressDto) {
    return this.prisma.organizationAddress.create({
      data: { organizationId, ...dto },
    });
  }

  async deleteAddress(organizationId: string, addressId: string) {
    const existing = await this.prisma.organizationAddress.findFirst({
      where: { id: addressId, organizationId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Address not found.');
    await this.prisma.organizationAddress.delete({ where: { id: existing.id } });
    return { deleted: true };
  }

  // ---- Business Identifiers (format validation != official govt verification) ----
  async upsertIdentifier(
    organizationId: string,
    actor: AuthenticatedUser,
    dto: UpsertIdentifierDto,
    meta: RequestMeta,
  ) {
    const check = validateIdentifierFormat(
      dto.identifierType,
      dto.issuingCountryCode,
      dto.identifierValue,
    );
    if (!check.valid) {
      throw new BadRequestException(check.message ?? 'Invalid identifier format.');
    }

    if (dto.fileAssetId) {
      await this.assertFileBelongsToOrg(dto.fileAssetId, organizationId);
    }

    return this.prisma.$transaction(async (tx) => {
      // Never auto-verify government identifiers; always reset to NOT_STARTED on change.
      const saved = await tx.organizationIdentifier.upsert({
        where: {
          organizationId_identifierType_issuingCountryCode: {
            organizationId,
            identifierType: dto.identifierType,
            issuingCountryCode: dto.issuingCountryCode,
          },
        },
        update: {
          identifierValue: check.normalized,
          issuingAuthority: dto.issuingAuthority ?? null,
          fileAssetId: dto.fileAssetId ?? null,
          verificationStatus: VerificationStatus.NOT_STARTED,
          verifiedAt: null,
        },
        create: {
          organizationId,
          identifierType: dto.identifierType,
          identifierValue: check.normalized,
          issuingCountryCode: dto.issuingCountryCode,
          issuingAuthority: dto.issuingAuthority ?? null,
          fileAssetId: dto.fileAssetId ?? null,
          verificationStatus: VerificationStatus.NOT_STARTED,
        },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'organization.identifier_saved',
          entityType: 'organization_identifier',
          entityId: saved.id,
          afterState: {
            identifierType: saved.identifierType,
            issuingCountryCode: saved.issuingCountryCode,
            formatValidated: true,
            officiallyVerified: false,
          },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return {
        ...saved,
        formatValidated: true,
        officiallyVerified: false,
      };
    });
  }

  // ---- Trade Profile, Countries, Categories ----
  async upsertTradeProfile(organizationId: string, dto: UpsertTradeProfileDto) {
    return this.prisma.organizationTradeProfile.upsert({
      where: { organizationId },
      update: { ...dto },
      create: { organizationId, ...dto },
    });
  }

  async replaceTradeCountries(organizationId: string, dto: ReplaceTradeCountriesDto) {
    return this.prisma.$transaction(async (tx) => {
      await tx.organizationTradeCountry.deleteMany({ where: { organizationId } });
      if (dto.countries.length > 0) {
        await tx.organizationTradeCountry.createMany({
          data: dto.countries.map((c) => ({
            organizationId,
            countryCode: c.countryCode,
            direction: c.direction,
            priority: c.priority ?? 0,
          })),
          skipDuplicates: true,
        });
      }
      return tx.organizationTradeCountry.findMany({ where: { organizationId } });
    });
  }

  async replaceCategories(organizationId: string, dto: ReplaceOrgCategoriesDto) {
    return this.prisma.$transaction(async (tx) => {
      await tx.organizationCategory.deleteMany({ where: { organizationId } });
      if (dto.categories.length > 0) {
        await tx.organizationCategory.createMany({
          data: dto.categories.map((c) => ({
            organizationId,
            categoryId: c.categoryId,
            role: c.role,
          })),
          skipDuplicates: true,
        });
      }
      return tx.organizationCategory.findMany({
        where: { organizationId },
        include: { category: { select: { id: true, code: true, name: true } } },
      });
    });
  }

  // ---- Factories ----
  async listFactories(organizationId: string) {
    return this.prisma.factory.findMany({
      where: { organizationId, archivedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createFactory(organizationId: string, dto: CreateFactoryDto) {
    return this.prisma.factory.create({
      data: { organizationId, ...dto },
    });
  }

  async updateFactory(organizationId: string, factoryId: string, dto: UpdateFactoryDto) {
    const existing = await this.prisma.factory.findFirst({
      where: { id: factoryId, organizationId, archivedAt: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Factory not found.');
    return this.prisma.factory.update({ where: { id: existing.id }, data: { ...dto } });
  }

  async archiveFactory(organizationId: string, factoryId: string) {
    const existing = await this.prisma.factory.findFirst({
      where: { id: factoryId, organizationId, archivedAt: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Factory not found.');
    await this.prisma.factory.update({
      where: { id: existing.id },
      data: { archivedAt: new Date() },
    });
    return { archived: true };
  }

  // ---- Members & Invitations ----
  async listMembers(organizationId: string) {
    const memberships = await this.prisma.organizationMembership.findMany({
      where: { organizationId, status: { not: MembershipStatus.REMOVED } },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            status: true,
            profile: { select: { firstName: true, lastName: true, displayName: true } },
          },
        },
        roles: { select: { role: { select: { code: true, name: true } } } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return memberships.map((m) => ({
      membershipId: m.id,
      status: m.status,
      joinedAt: m.joinedAt,
      user: m.user,
      roles: m.roles.map((r) => r.role.code),
    }));
  }

  async inviteMember(
    organizationId: string,
    actor: AuthenticatedUser,
    dto: InviteMemberDto,
    meta: RequestMeta,
  ) {
    const email = normalizeEmail(dto.email);
    const role = await this.prisma.role.findUnique({ where: { code: dto.roleCode } });
    if (!role || role.scope !== RoleScope.ORGANIZATION) {
      throw new BadRequestException('Invalid organization-scoped role code.');
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + this.invitationTtlSeconds * 1000);

    const invitation = await this.prisma.$transaction(async (tx) => {
      const created = await tx.organizationInvitation.create({
        data: {
          organizationId,
          email,
          roleId: role.id,
          tokenHash,
          status: InvitationStatus.PENDING,
          invitedByUserId: actor.id,
          expiresAt,
        },
        include: { organization: { select: { legalName: true } } },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'organization.member_invited',
          entityType: 'organization_invitation',
          entityId: created.id,
          afterState: { roleCode: role.code },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return created;
    });

    const acceptUrl = `${this.publicWebUrl}/accept-invite?token=${encodeURIComponent(rawToken)}`;
    await this.emailSender.send({
      to: email,
      subject: `Invitation to join ${invitation.organization.legalName} on NBK GlobalTrade.ai`,
      text: `You have been invited to join ${invitation.organization.legalName} as ${role.name}.\n\nAccept invitation:\n${acceptUrl}\n\nInvitation token: ${rawToken}`,
    });

    return {
      id: invitation.id,
      organizationId: invitation.organizationId,
      email: invitation.email,
      roleCode: role.code,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
    };
  }

  async acceptInvitation(user: AuthenticatedUser, rawToken: string, meta: RequestMeta) {
    const tokenHash = sha256Hex(rawToken.trim());
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const invitation = await tx.organizationInvitation.findUnique({
        where: { tokenHash },
        include: { role: { select: { id: true, code: true, scope: true } } },
      });

      if (!invitation) throw new BadRequestException('Invalid invitation token.');
      if (invitation.status !== InvitationStatus.PENDING || invitation.acceptedAt) {
        throw new BadRequestException('Invitation is no longer valid.');
      }
      if (invitation.expiresAt <= now) {
        await tx.organizationInvitation.update({
          where: { id: invitation.id },
          data: { status: InvitationStatus.EXPIRED },
        });
        throw new BadRequestException('Invitation has expired.');
      }
      if (normalizeEmail(user.email) !== normalizeEmail(invitation.email)) {
        throw new ForbiddenException('This invitation was issued for a different email address.');
      }
      if (invitation.role.scope !== RoleScope.ORGANIZATION) {
        throw new BadRequestException('Invalid invitation role scope.');
      }

      const claimed = await tx.organizationInvitation.updateMany({
        where: { id: invitation.id, status: InvitationStatus.PENDING },
        data: {
          status: InvitationStatus.ACCEPTED,
          acceptedAt: now,
          acceptedByUserId: user.id,
        },
      });
      if (claimed.count !== 1) {
        throw new ConflictException('Invitation has already been accepted.');
      }

      const membership = await tx.organizationMembership.upsert({
        where: {
          organizationId_userId: {
            organizationId: invitation.organizationId,
            userId: user.id,
          },
        },
        update: { status: MembershipStatus.ACTIVE, removedAt: null, joinedAt: now },
        create: {
          organizationId: invitation.organizationId,
          userId: user.id,
          status: MembershipStatus.ACTIVE,
          invitedByUserId: invitation.invitedByUserId,
          joinedAt: now,
        },
      });

      await tx.membershipRole.upsert({
        where: {
          membershipId_roleId: { membershipId: membership.id, roleId: invitation.role.id },
        },
        update: {},
        create: {
          membershipId: membership.id,
          roleId: invitation.role.id,
          assignedByUserId: invitation.invitedByUserId,
        },
      });

      await this.audit.record(
        {
          organizationId: invitation.organizationId,
          actorUserId: user.id,
          action: 'organization.invitation_accepted',
          entityType: 'organization_membership',
          entityId: membership.id,
          afterState: { roleCode: invitation.role.code },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return {
        organizationId: invitation.organizationId,
        membershipId: membership.id,
        roleCode: invitation.role.code,
      };
    });
  }

  async updateMemberRoles(
    organizationId: string,
    membershipId: string,
    actor: AuthenticatedUser,
    dto: UpdateMemberRolesDto,
    meta: RequestMeta,
  ) {
    if (dto.roleCodes.length === 0) {
      throw new BadRequestException('At least one organization role code is required.');
    }

    return this.prisma.$transaction(async (tx) => {
      // Serialize concurrent owner removals / role changes on this organization row.
      await tx.$queryRaw`SELECT id FROM "organizations" WHERE id = ${organizationId}::uuid FOR UPDATE`;

      const membership = await tx.organizationMembership.findFirst({
        where: { id: membershipId, organizationId, status: MembershipStatus.ACTIVE },
        include: { roles: { include: { role: true } } },
      });
      if (!membership) throw new NotFoundException('Membership not found.');

      const requestedRoles = await tx.role.findMany({
        where: { code: { in: dto.roleCodes } },
      });
      if (requestedRoles.length !== new Set(dto.roleCodes).size) {
        throw new BadRequestException('One or more role codes are invalid.');
      }
      if (requestedRoles.some((r) => r.scope !== RoleScope.ORGANIZATION)) {
        throw new ForbiddenException('Cannot assign platform-scoped roles within an organization.');
      }

      const wasOwner = membership.roles.some((mr) => mr.role.code === 'ORG_OWNER');
      const willBeOwner = requestedRoles.some((r) => r.code === 'ORG_OWNER');

      if (wasOwner && !willBeOwner) {
        await this.assertAnotherOwnerExists(tx, organizationId, membership.id);
      }

      await tx.membershipRole.deleteMany({ where: { membershipId: membership.id } });
      await tx.membershipRole.createMany({
        data: requestedRoles.map((r) => ({
          membershipId: membership.id,
          roleId: r.id,
          assignedByUserId: actor.id,
        })),
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'organization.member_roles_updated',
          entityType: 'organization_membership',
          entityId: membership.id,
          beforeState: { roles: membership.roles.map((r) => r.role.code) },
          afterState: { roles: requestedRoles.map((r) => r.code) },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return {
        membershipId: membership.id,
        roles: requestedRoles.map((r) => r.code),
      };
    });
  }

  async removeMember(
    organizationId: string,
    membershipId: string,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Serialize concurrent owner removals / role changes on this organization row.
      await tx.$queryRaw`SELECT id FROM "organizations" WHERE id = ${organizationId}::uuid FOR UPDATE`;

      const membership = await tx.organizationMembership.findFirst({
        where: { id: membershipId, organizationId, status: MembershipStatus.ACTIVE },
        include: { roles: { include: { role: true } } },
      });
      if (!membership) throw new NotFoundException('Membership not found.');

      const isOwner = membership.roles.some((mr) => mr.role.code === 'ORG_OWNER');
      if (isOwner) {
        await this.assertAnotherOwnerExists(tx, organizationId, membership.id);
      }

      await tx.organizationMembership.update({
        where: { id: membership.id },
        data: { status: MembershipStatus.REMOVED, removedAt: new Date() },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'organization.member_removed',
          entityType: 'organization_membership',
          entityId: membership.id,
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return { removed: true };
    });
  }

  private async assertAnotherOwnerExists(
    tx: Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
    organizationId: string,
    excludingMembershipId: string,
  ): Promise<void> {
    // Caller holds FOR UPDATE lock on organizations(id) inside this transaction.
    const otherOwners = await tx.organizationMembership.count({
      where: {
        organizationId,
        status: MembershipStatus.ACTIVE,
        id: { not: excludingMembershipId },
        roles: { some: { role: { code: 'ORG_OWNER' } } },
      },
    });
    if (otherOwners === 0) {
      throw new ConflictException(
        'Cannot remove or demote the final ORG_OWNER without transferring ownership first.',
      );
    }
  }

  private async assertFileBelongsToOrg(fileAssetId: string, organizationId: string): Promise<void> {
    const file = await this.prisma.fileAsset.findFirst({
      where: { id: fileAssetId, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!file) {
      throw new ForbiddenException('Referenced file asset does not belong to this organization.');
    }
  }
}
