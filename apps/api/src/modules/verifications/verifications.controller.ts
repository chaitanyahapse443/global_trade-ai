import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { VerificationStatus } from '@prisma/client';
import { AuthenticatedUser, RequestWithAuth } from '../../common/auth/auth.types';
import {
  CurrentUser,
  RequirePermissions,
  RequirePlatformRoles,
} from '../../common/decorators/auth.decorators';
import { OrgMembershipGuard } from '../../common/guards/org-membership.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { PlatformRolesGuard } from '../../common/guards/platform-roles.guard';
import { RequestMeta } from '../auth/auth.service';
import {
  AttachVerificationDocumentDto,
  CreateBankReferenceDto,
  CreateVerificationDto,
  ReviewVerificationDto,
} from './dto/verifications.dto';
import { VerificationsService } from './verifications.service';

const metaFrom = (req: RequestWithAuth): RequestMeta => ({
  requestId: req.requestId,
  ipAddress: req.ip,
  userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
});

@ApiTags('Business Verification')
@ApiBearerAuth('bearer-jwt')
@Controller()
export class VerificationsController {
  constructor(private readonly verifications: VerificationsService) {}

  @Post('organizations/:organizationId/verifications')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('verification:submit')
  @ApiOperation({ summary: 'Create a draft business verification application' })
  createDraft(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateVerificationDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.verifications.createDraft(organizationId, user, dto, metaFrom(req));
  }

  @Get('organizations/:organizationId/verifications')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('verification:read')
  listForOrg(@Param('organizationId', ParseUUIDPipe) organizationId: string) {
    return this.verifications.listForOrg(organizationId);
  }

  @Get('organizations/:organizationId/verifications/:verificationId')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('verification:read')
  getForOrg(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('verificationId', ParseUUIDPipe) verificationId: string,
  ) {
    return this.verifications.getForOrg(organizationId, verificationId);
  }

  @Post('organizations/:organizationId/verifications/:verificationId/documents')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('verification:submit')
  attachDocument(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('verificationId', ParseUUIDPipe) verificationId: string,
    @Body() dto: AttachVerificationDocumentDto,
  ) {
    return this.verifications.attachDocument(organizationId, verificationId, dto);
  }

  @Post('organizations/:organizationId/verifications/:verificationId/submit')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('verification:submit')
  submit(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('verificationId', ParseUUIDPipe) verificationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithAuth,
  ) {
    return this.verifications.submit(organizationId, verificationId, user, metaFrom(req));
  }

  @Post('organizations/:organizationId/bank-references')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('verification:submit')
  @ApiOperation({ summary: 'Store safe bank verification reference (no raw bank credentials)' })
  createBankRef(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBankReferenceDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.verifications.createBankReference(organizationId, user, dto, metaFrom(req));
  }

  @Get('admin/verifications')
  @UseGuards(PlatformRolesGuard, PermissionsGuard)
  @RequirePlatformRoles('PLATFORM_ADMIN', 'PLATFORM_VERIFIER')
  @RequirePermissions('verification:review')
  @ApiOperation({ summary: 'List verification review queue (platform reviewers only)' })
  listAdminQueue(@Query('status') status?: VerificationStatus) {
    return this.verifications.listAdminQueue(status);
  }

  @Post('admin/verifications/:verificationId/reviews')
  @UseGuards(PlatformRolesGuard, PermissionsGuard)
  @RequirePlatformRoles('PLATFORM_ADMIN', 'PLATFORM_VERIFIER')
  @RequirePermissions('verification:review')
  @ApiOperation({ summary: 'Record verification review decision (cannot self-approve own org)' })
  review(
    @Param('verificationId', ParseUUIDPipe) verificationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReviewVerificationDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.verifications.review(verificationId, user, dto, metaFrom(req));
  }
}
