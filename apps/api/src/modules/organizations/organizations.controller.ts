import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, RequestWithAuth } from '../../common/auth/auth.types';
import { CurrentUser, RequirePermissions } from '../../common/decorators/auth.decorators';
import { OrgMembershipGuard } from '../../common/guards/org-membership.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequestMeta } from '../auth/auth.service';
import {
  AcceptInvitationDto,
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
import { OrganizationsService } from './organizations.service';

const metaFrom = (req: RequestWithAuth): RequestMeta => ({
  requestId: req.requestId,
  ipAddress: req.ip,
  userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
});

@ApiTags('Organizations')
@ApiBearerAuth('bearer-jwt')
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly orgs: OrganizationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create organization and assign creator as ORG_OWNER' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateOrganizationDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.orgs.create(user, dto, metaFrom(req));
  }

  @Get()
  @ApiOperation({ summary: 'List organizations accessible to the current user' })
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.orgs.listMyOrganizations(user.id);
  }

  @Post('invitations/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept an organization invitation token' })
  acceptInvitation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AcceptInvitationDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.orgs.acceptInvitation(user, dto.token, metaFrom(req));
  }

  @Get(':organizationId')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:read')
  @ApiHeader({ name: 'X-Organization-Id', required: false })
  @ApiOperation({ summary: 'Get organization details (active member only)' })
  getById(@Param('organizationId', ParseUUIDPipe) organizationId: string) {
    return this.orgs.getById(organizationId);
  }

  @Patch(':organizationId')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:update')
  @ApiOperation({ summary: 'Update organization profile' })
  update(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateOrganizationDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.orgs.update(organizationId, user, dto, metaFrom(req));
  }

  @Post(':organizationId/addresses')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:update')
  addAddress(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Body() dto: CreateAddressDto,
  ) {
    return this.orgs.addAddress(organizationId, dto);
  }

  @Delete(':organizationId/addresses/:addressId')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:update')
  deleteAddress(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('addressId', ParseUUIDPipe) addressId: string,
  ) {
    return this.orgs.deleteAddress(organizationId, addressId);
  }

  @Put(':organizationId/identifiers')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:update')
  @ApiOperation({
    summary: 'Save business identifier (format validation only; NOT official government verification)',
  })
  upsertIdentifier(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpsertIdentifierDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.orgs.upsertIdentifier(organizationId, user, dto, metaFrom(req));
  }

  @Put(':organizationId/trade-profile')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:update')
  upsertTradeProfile(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Body() dto: UpsertTradeProfileDto,
  ) {
    return this.orgs.upsertTradeProfile(organizationId, dto);
  }

  @Put(':organizationId/trade-countries')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:update')
  replaceTradeCountries(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Body() dto: ReplaceTradeCountriesDto,
  ) {
    return this.orgs.replaceTradeCountries(organizationId, dto);
  }

  @Put(':organizationId/categories')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:update')
  replaceCategories(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Body() dto: ReplaceOrgCategoriesDto,
  ) {
    return this.orgs.replaceCategories(organizationId, dto);
  }

  @Get(':organizationId/factories')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:read')
  listFactories(@Param('organizationId', ParseUUIDPipe) organizationId: string) {
    return this.orgs.listFactories(organizationId);
  }

  @Post(':organizationId/factories')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:manage_factories')
  createFactory(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Body() dto: CreateFactoryDto,
  ) {
    return this.orgs.createFactory(organizationId, dto);
  }

  @Patch(':organizationId/factories/:factoryId')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:manage_factories')
  updateFactory(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('factoryId', ParseUUIDPipe) factoryId: string,
    @Body() dto: UpdateFactoryDto,
  ) {
    return this.orgs.updateFactory(organizationId, factoryId, dto);
  }

  @Delete(':organizationId/factories/:factoryId')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:manage_factories')
  archiveFactory(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('factoryId', ParseUUIDPipe) factoryId: string,
  ) {
    return this.orgs.archiveFactory(organizationId, factoryId);
  }

  @Get(':organizationId/members')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:manage_members')
  listMembers(@Param('organizationId', ParseUUIDPipe) organizationId: string) {
    return this.orgs.listMembers(organizationId);
  }

  @Post(':organizationId/invitations')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:invite_members')
  inviteMember(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InviteMemberDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.orgs.inviteMember(organizationId, user, dto, metaFrom(req));
  }

  @Patch(':organizationId/members/:membershipId/roles')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:manage_members')
  updateMemberRoles(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateMemberRolesDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.orgs.updateMemberRoles(organizationId, membershipId, user, dto, metaFrom(req));
  }

  @Delete(':organizationId/members/:membershipId')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('org:manage_members')
  removeMember(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithAuth,
  ) {
    return this.orgs.removeMember(organizationId, membershipId, user, metaFrom(req));
  }
}
