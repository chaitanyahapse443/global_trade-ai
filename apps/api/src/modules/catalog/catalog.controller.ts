import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductStatus } from '@prisma/client';
import { AuthenticatedUser, RequestWithAuth } from '../../common/auth/auth.types';
import { CurrentUser, Public, RequirePermissions } from '../../common/decorators/auth.decorators';
import { OrgMembershipGuard } from '../../common/guards/org-membership.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequestMeta } from '../auth/auth.service';
import { CatalogService } from './catalog.service';
import {
  AddProductCertificateDto,
  AddProductMediaDto,
  CreateHsCodeCandidateDto,
  CreatePackagingDto,
  CreateProductDto,
  ListOrgProductsQueryDto,
  ListPublicProductsQueryDto,
  ReplacePricingTiersDto,
  ReplaceProductSpecsDto,
  ReviewHsCodeCandidateDto,
  UpdateProductDto,
} from './dto/catalog.dto';

const metaFrom = (req: RequestWithAuth): RequestMeta => ({
  requestId: req.requestId,
  ipAddress: req.ip,
  userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
});

@ApiTags('Product Catalog')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  // ---- Public Discovery (PUBLISHED only, no private supplier info) ----
  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List active hierarchical product categories' })
  listCategories() {
    return this.catalog.listCategories();
  }

  @Public()
  @Get('products')
  @ApiOperation({ summary: 'Search and filter PUBLISHED catalog products' })
  listPublicProducts(@Query() query: ListPublicProductsQueryDto) {
    return this.catalog.listPublicProducts(query);
  }

  @Public()
  @Get('products/:productId')
  @ApiOperation({ summary: 'Retrieve a single PUBLISHED product (drafts are never exposed)' })
  getPublicProduct(@Param('productId', ParseUUIDPipe) productId: string) {
    return this.catalog.getPublicProduct(productId);
  }

  // ---- Tenant-Scoped Product Management ----
  @Get('organizations/:organizationId/products')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:read')
  listOrgProducts(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Query() query: ListOrgProductsQueryDto,
  ) {
    return this.catalog.listOrgProducts(organizationId, query);
  }

  @Get('organizations/:organizationId/products/:productId')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:read')
  getOrgProduct(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.catalog.getOrgProduct(organizationId, productId);
  }

  @Post('organizations/:organizationId/products')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:create')
  createProduct(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProductDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.catalog.createProduct(organizationId, user, dto, metaFrom(req));
  }

  @Patch('organizations/:organizationId/products/:productId')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:update')
  updateProduct(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProductDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.catalog.updateProduct(organizationId, productId, user, dto, metaFrom(req));
  }

  @Post('organizations/:organizationId/products/:productId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:publish')
  publish(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithAuth,
  ) {
    return this.catalog.changeStatus(
      organizationId,
      productId,
      ProductStatus.PUBLISHED,
      user,
      metaFrom(req),
    );
  }

  @Post('organizations/:organizationId/products/:productId/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:publish')
  unpublish(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithAuth,
  ) {
    return this.catalog.changeStatus(
      organizationId,
      productId,
      ProductStatus.DRAFT,
      user,
      metaFrom(req),
    );
  }

  @Post('organizations/:organizationId/products/:productId/archive')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:archive')
  archive(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithAuth,
  ) {
    return this.catalog.changeStatus(
      organizationId,
      productId,
      ProductStatus.ARCHIVED,
      user,
      metaFrom(req),
    );
  }

  @Put('organizations/:organizationId/products/:productId/specifications')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:update')
  replaceSpecs(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: ReplaceProductSpecsDto,
  ) {
    return this.catalog.replaceSpecifications(organizationId, productId, dto);
  }

  @Post('organizations/:organizationId/products/:productId/media')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:update')
  addMedia(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: AddProductMediaDto,
  ) {
    return this.catalog.addMedia(organizationId, productId, dto);
  }

  @Post('organizations/:organizationId/products/:productId/certificates')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:update')
  addCertificate(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: AddProductCertificateDto,
  ) {
    return this.catalog.addCertificate(organizationId, productId, dto);
  }

  @Post('organizations/:organizationId/products/:productId/packaging')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:update')
  addPackaging(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreatePackagingDto,
  ) {
    return this.catalog.addPackaging(organizationId, productId, dto);
  }

  @Put('organizations/:organizationId/products/:productId/pricing-tiers')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:update')
  replacePricingTiers(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: ReplacePricingTiersDto,
  ) {
    return this.catalog.replacePricingTiers(organizationId, productId, dto);
  }

  @Post('organizations/:organizationId/products/:productId/hs-candidates')
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:update')
  addHsCandidate(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: CreateHsCodeCandidateDto,
  ) {
    return this.catalog.addHsCodeCandidate(organizationId, productId, dto);
  }

  @Post('organizations/:organizationId/products/:productId/hs-candidates/:candidateId/review')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('bearer-jwt')
  @UseGuards(OrgMembershipGuard, PermissionsGuard)
  @RequirePermissions('product:review_hs')
  reviewHsCandidate(
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Param('candidateId', ParseUUIDPipe) candidateId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ReviewHsCodeCandidateDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.catalog.reviewHsCodeCandidate(
      organizationId,
      productId,
      candidateId,
      user,
      dto,
      metaFrom(req),
    );
  }
}
