import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DataProvenanceSource,
  HsCodeStatus,
  Prisma,
  ProductStatus,
  ReviewStatus,
} from '@prisma/client';
import { AuthenticatedUser } from '../../common/auth/auth.types';
import { buildPaginationMeta } from '../../common/dto/pagination.dto';
import { slugify } from '../../common/utils/crypto.util';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { RequestMeta } from '../auth/auth.service';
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
import { validatePricingTiers } from './pricing-validation.util';

const PUBLIC_PRODUCT_SELECT = {
  id: true,
  organizationId: true,
  categoryId: true,
  sku: true,
  slug: true,
  name: true,
  shortDescription: true,
  description: true,
  internationalDescription: true,
  descriptionSource: true,
  hsCode: true,
  hsCodeStatus: true,
  hsCodeSource: true,
  keywords: true,
  seoTitle: true,
  seoDescription: true,
  countryOfOriginCode: true,
  moqQuantity: true,
  unitOfMeasureCode: true,
  currencyCode: true,
  unitPriceMin: true,
  unitPriceMax: true,
  productionCapacityQty: true,
  productionCapacityPeriod: true,
  leadTimeMinDays: true,
  leadTimeMaxDays: true,
  status: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, code: true, slug: true, name: true } },
  organization: {
    select: {
      id: true,
      legalName: true,
      tradeName: true,
      slug: true,
      primaryCountryCode: true,
      verificationStatus: true,
    },
  },
  specifications: { orderBy: { sortOrder: 'asc' as const } },
  media: {
    orderBy: { sortOrder: 'asc' as const },
    select: {
      id: true,
      fileAssetId: true,
      mediaType: true,
      altText: true,
      caption: true,
      sortOrder: true,
      isPrimary: true,
    },
  },
  packagingOptions: true,
  pricingTiers: { orderBy: { minQuantity: 'asc' as const } },
} satisfies Prisma.ProductSelect;

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  listCategories() {
    return this.prisma.productCategory.findMany({
      where: { isActive: true, archivedAt: null },
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async listPublicProducts(query: ListPublicProductsQueryDto) {
    if ((query.minPrice || query.maxPrice) && !query.currencyCode) {
      throw new BadRequestException(
        'currencyCode is required when filtering by minPrice or maxPrice.',
      );
    }

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.PUBLISHED,
      deletedAt: null,
      archivedAt: null,
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.countryOfOriginCode
        ? { countryOfOriginCode: query.countryOfOriginCode }
        : {}),
      ...(query.currencyCode ? { currencyCode: query.currencyCode } : {}),
      ...(query.minPrice ? { unitPriceMin: { gte: new Prisma.Decimal(query.minPrice) } } : {}),
      ...(query.maxPrice ? { unitPriceMax: { lte: new Prisma.Decimal(query.maxPrice) } } : {}),
      ...(query.maxMoq ? { moqQuantity: { lte: new Prisma.Decimal(query.maxMoq) } } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { shortDescription: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
              { internationalDescription: { contains: query.search, mode: 'insensitive' } },
              { hsCode: { contains: query.search, mode: 'insensitive' } },
              { keywords: { has: query.search.toLowerCase() } },
            ],
          }
        : {}),
    };

    const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);
    const skip = (query.page - 1) * query.limit;

    const [items, totalItems] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        select: PUBLIC_PRODUCT_SELECT,
        orderBy,
        skip,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(query.page, query.limit, totalItems),
    };
  }

  async getPublicProduct(productId: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        status: ProductStatus.PUBLISHED,
        deletedAt: null,
        archivedAt: null,
      },
      select: PUBLIC_PRODUCT_SELECT,
    });
    if (!product) {
      throw new NotFoundException('Published product not found.');
    }
    return product;
  }

  async listOrgProducts(organizationId: string, query: ListOrgProductsQueryDto) {
    if ((query.minPrice || query.maxPrice) && !query.currencyCode) {
      throw new BadRequestException(
        'currencyCode is required when filtering by minPrice or maxPrice.',
      );
    }

    const where: Prisma.ProductWhereInput = {
      organizationId,
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.countryOfOriginCode
        ? { countryOfOriginCode: query.countryOfOriginCode }
        : {}),
      ...(query.currencyCode ? { currencyCode: query.currencyCode } : {}),
      ...(query.minPrice ? { unitPriceMin: { gte: new Prisma.Decimal(query.minPrice) } } : {}),
      ...(query.maxPrice ? { unitPriceMax: { lte: new Prisma.Decimal(query.maxPrice) } } : {}),
      ...(query.maxMoq ? { moqQuantity: { lte: new Prisma.Decimal(query.maxMoq) } } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { sku: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);
    const skip = (query.page - 1) * query.limit;

    const [items, totalItems] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, code: true, name: true } },
          specifications: { orderBy: { sortOrder: 'asc' } },
          media: { orderBy: { sortOrder: 'asc' } },
          certificates: true,
          packagingOptions: true,
          pricingTiers: { orderBy: { minQuantity: 'asc' } },
          hsCodeCandidates: { orderBy: { createdAt: 'desc' } },
        },
        orderBy,
        skip,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(query.page, query.limit, totalItems),
    };
  }

  async getOrgProduct(organizationId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, organizationId, deletedAt: null },
      include: {
        category: { select: { id: true, code: true, name: true } },
        specifications: { orderBy: { sortOrder: 'asc' } },
        media: { orderBy: { sortOrder: 'asc' } },
        certificates: true,
        packagingOptions: true,
        pricingTiers: { orderBy: { minQuantity: 'asc' } },
        hsCodeCandidates: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!product) {
      throw new NotFoundException('Product not found in this organization.');
    }
    return product;
  }

  async createProduct(
    organizationId: string,
    actor: AuthenticatedUser,
    dto: CreateProductDto,
    meta: RequestMeta,
  ) {
    this.validatePriceAndLeadRanges(
      dto.unitPriceMin,
      dto.unitPriceMax,
      dto.leadTimeMinDays,
      dto.leadTimeMaxDays,
    );
    if (new Prisma.Decimal(dto.moqQuantity).lte(0)) {
      throw new BadRequestException('moqQuantity must be greater than zero.');
    }

    const slug = `${slugify(dto.name) || 'product'}-${randomBytes(3).toString('hex')}`;

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          organizationId,
          categoryId: dto.categoryId,
          sku: dto.sku.trim(),
          slug,
          name: dto.name.trim(),
          shortDescription: dto.shortDescription ?? null,
          description: dto.description ?? null,
          internationalDescription: dto.internationalDescription ?? null,
          keywords: (dto.keywords ?? []).map((k) => k.trim().toLowerCase()).filter(Boolean),
          seoTitle: dto.seoTitle ?? null,
          seoDescription: dto.seoDescription ?? null,
          countryOfOriginCode: dto.countryOfOriginCode,
          moqQuantity: new Prisma.Decimal(dto.moqQuantity),
          unitOfMeasureCode: dto.unitOfMeasureCode,
          currencyCode: dto.currencyCode,
          unitPriceMin: dto.unitPriceMin ? new Prisma.Decimal(dto.unitPriceMin) : null,
          unitPriceMax: dto.unitPriceMax ? new Prisma.Decimal(dto.unitPriceMax) : null,
          productionCapacityQty: dto.productionCapacityQty
            ? new Prisma.Decimal(dto.productionCapacityQty)
            : null,
          productionCapacityPeriod: dto.productionCapacityPeriod ?? null,
          leadTimeMinDays: dto.leadTimeMinDays ?? null,
          leadTimeMaxDays: dto.leadTimeMaxDays ?? null,
          status: ProductStatus.DRAFT,
        },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'product.created',
          entityType: 'product',
          entityId: created.id,
          afterState: { sku: created.sku, status: created.status },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return created;
    });
  }

  async updateProduct(
    organizationId: string,
    productId: string,
    actor: AuthenticatedUser,
    dto: UpdateProductDto,
    meta: RequestMeta,
  ) {
    const existing = await this.assertProductInOrg(organizationId, productId);
    this.validatePriceAndLeadRanges(
      dto.unitPriceMin ?? existing.unitPriceMin?.toString(),
      dto.unitPriceMax ?? existing.unitPriceMax?.toString(),
      dto.leadTimeMinDays ?? existing.leadTimeMinDays ?? undefined,
      dto.leadTimeMaxDays ?? existing.leadTimeMaxDays ?? undefined,
    );
    if (dto.moqQuantity && new Prisma.Decimal(dto.moqQuantity).lte(0)) {
      throw new BadRequestException('moqQuantity must be greater than zero.');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id: productId },
        data: {
          ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.shortDescription !== undefined ? { shortDescription: dto.shortDescription } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.internationalDescription !== undefined
            ? { internationalDescription: dto.internationalDescription }
            : {}),
          ...(dto.keywords !== undefined
            ? { keywords: dto.keywords.map((k) => k.trim().toLowerCase()).filter(Boolean) }
            : {}),
          ...(dto.seoTitle !== undefined ? { seoTitle: dto.seoTitle } : {}),
          ...(dto.seoDescription !== undefined ? { seoDescription: dto.seoDescription } : {}),
          ...(dto.moqQuantity !== undefined
            ? { moqQuantity: new Prisma.Decimal(dto.moqQuantity) }
            : {}),
          ...(dto.unitPriceMin !== undefined
            ? { unitPriceMin: new Prisma.Decimal(dto.unitPriceMin) }
            : {}),
          ...(dto.unitPriceMax !== undefined
            ? { unitPriceMax: new Prisma.Decimal(dto.unitPriceMax) }
            : {}),
          ...(dto.productionCapacityQty !== undefined
            ? { productionCapacityQty: new Prisma.Decimal(dto.productionCapacityQty) }
            : {}),
          ...(dto.productionCapacityPeriod !== undefined
            ? { productionCapacityPeriod: dto.productionCapacityPeriod }
            : {}),
          ...(dto.leadTimeMinDays !== undefined ? { leadTimeMinDays: dto.leadTimeMinDays } : {}),
          ...(dto.leadTimeMaxDays !== undefined ? { leadTimeMaxDays: dto.leadTimeMaxDays } : {}),
        },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'product.updated',
          entityType: 'product',
          entityId: productId,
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

  async changeStatus(
    organizationId: string,
    productId: string,
    targetStatus: ProductStatus,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ) {
    const existing = await this.assertProductInOrg(organizationId, productId);
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id: productId },
        data: {
          status: targetStatus,
          ...(targetStatus === ProductStatus.PUBLISHED ? { publishedAt: now, archivedAt: null } : {}),
          ...(targetStatus === ProductStatus.ARCHIVED ? { archivedAt: now } : {}),
        },
      });

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: `product.${targetStatus.toLowerCase()}`,
          entityType: 'product',
          entityId: productId,
          beforeState: { status: existing.status },
          afterState: { status: targetStatus },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return updated;
    });
  }

  async replaceSpecifications(
    organizationId: string,
    productId: string,
    dto: ReplaceProductSpecsDto,
  ) {
    await this.assertProductInOrg(organizationId, productId);
    return this.prisma.$transaction(async (tx) => {
      await tx.productSpecification.deleteMany({ where: { productId, organizationId } });
      if (dto.specifications.length > 0) {
        await tx.productSpecification.createMany({
          data: dto.specifications.map((s, idx) => ({
            productId,
            organizationId,
            groupName: s.groupName ?? null,
            specKey: s.specKey.trim(),
            specValue: s.specValue.trim(),
            unitOfMeasureCode: s.unitOfMeasureCode ?? null,
            sortOrder: s.sortOrder ?? idx,
            isFilterable: s.isFilterable ?? false,
          })),
        });
      }
      return tx.productSpecification.findMany({
        where: { productId, organizationId },
        orderBy: { sortOrder: 'asc' },
      });
    });
  }

  async addMedia(organizationId: string, productId: string, dto: AddProductMediaDto) {
    await this.assertProductInOrg(organizationId, productId);
    await this.assertFileBelongsToOrg(dto.fileAssetId, organizationId);

    return this.prisma.productMedia.create({
      data: {
        productId,
        organizationId,
        fileAssetId: dto.fileAssetId,
        mediaType: dto.mediaType,
        altText: dto.altText ?? null,
        caption: dto.caption ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isPrimary: dto.isPrimary ?? false,
      },
    });
  }

  async addCertificate(
    organizationId: string,
    productId: string,
    dto: AddProductCertificateDto,
  ) {
    await this.assertProductInOrg(organizationId, productId);
    if (dto.fileAssetId) {
      await this.assertFileBelongsToOrg(dto.fileAssetId, organizationId);
    }
    return this.prisma.productCertificate.create({
      data: {
        productId,
        organizationId,
        fileAssetId: dto.fileAssetId ?? null,
        certificateType: dto.certificateType.trim(),
        certificateNumber: dto.certificateNumber ?? null,
        issuingBody: dto.issuingBody ?? null,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async addPackaging(organizationId: string, productId: string, dto: CreatePackagingDto) {
    await this.assertProductInOrg(organizationId, productId);
    const units = new Prisma.Decimal(dto.unitsPerPackage);
    if (units.lte(0)) {
      throw new BadRequestException('unitsPerPackage must be greater than zero.');
    }
    if (dto.netWeightKg && dto.grossWeightKg) {
      if (new Prisma.Decimal(dto.grossWeightKg).lt(new Prisma.Decimal(dto.netWeightKg))) {
        throw new BadRequestException('grossWeightKg must be >= netWeightKg.');
      }
    }

    return this.prisma.productPackaging.create({
      data: {
        productId,
        organizationId,
        packagingType: dto.packagingType.trim(),
        unitsPerPackage: units,
        unitOfMeasureCode: dto.unitOfMeasureCode,
        netWeightKg: dto.netWeightKg ? new Prisma.Decimal(dto.netWeightKg) : null,
        grossWeightKg: dto.grossWeightKg ? new Prisma.Decimal(dto.grossWeightKg) : null,
        lengthCm: dto.lengthCm ? new Prisma.Decimal(dto.lengthCm) : null,
        widthCm: dto.widthCm ? new Prisma.Decimal(dto.widthCm) : null,
        heightCm: dto.heightCm ? new Prisma.Decimal(dto.heightCm) : null,
        volumeCbm: dto.volumeCbm ? new Prisma.Decimal(dto.volumeCbm) : null,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async replacePricingTiers(
    organizationId: string,
    productId: string,
    dto: ReplacePricingTiersDto,
  ) {
    await this.assertProductInOrg(organizationId, productId);
    validatePricingTiers(dto.tiers);

    return this.prisma.$transaction(async (tx) => {
      await tx.productPricingTier.deleteMany({ where: { productId, organizationId } });
      if (dto.tiers.length > 0) {
        await tx.productPricingTier.createMany({
          data: dto.tiers.map((t) => ({
            productId,
            organizationId,
            minQuantity: new Prisma.Decimal(t.minQuantity),
            maxQuantity: t.maxQuantity ? new Prisma.Decimal(t.maxQuantity) : null,
            unitPrice: new Prisma.Decimal(t.unitPrice),
            currencyCode: t.currencyCode,
            incoterm: t.incoterm?.toUpperCase() ?? null,
          })),
        });
      }
      return tx.productPricingTier.findMany({
        where: { productId, organizationId },
        orderBy: { minQuantity: 'asc' },
      });
    });
  }

  async addHsCodeCandidate(
    organizationId: string,
    productId: string,
    dto: CreateHsCodeCandidateDto,
  ) {
    await this.assertProductInOrg(organizationId, productId);

    // Ordinary organization endpoints ALWAYS record HUMAN provenance.
    // AI_SUGGESTED / modelVersion / confidence are reserved exclusively for the
    // future signed service-to-service internal AI endpoint (Member 1 / Member 2).
    return this.prisma.productHsCodeCandidate.create({
      data: {
        productId,
        organizationId,
        hsCode: dto.hsCode,
        description: dto.description ?? null,
        source: DataProvenanceSource.HUMAN,
        sourceReference: dto.sourceReference ?? null,
        modelVersion: null,
        confidence: null,
        reviewStatus: ReviewStatus.PENDING,
      },
    });
  }

  async reviewHsCodeCandidate(
    organizationId: string,
    productId: string,
    candidateId: string,
    actor: AuthenticatedUser,
    dto: ReviewHsCodeCandidateDto,
    meta: RequestMeta,
  ) {
    await this.assertProductInOrg(organizationId, productId);
    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const candidate = await tx.productHsCodeCandidate.findFirst({
        where: { id: candidateId, productId, organizationId },
      });
      if (!candidate) {
        throw new NotFoundException('HS code candidate not found.');
      }

      const updatedCandidate = await tx.productHsCodeCandidate.update({
        where: { id: candidate.id },
        data: {
          reviewStatus: dto.reviewStatus,
          reviewedByUserId: actor.id,
          reviewedAt: now,
          reviewNotes: dto.reviewNotes ?? null,
        },
      });

      if (dto.reviewStatus === ReviewStatus.APPROVED) {
        await tx.product.update({
          where: { id: productId },
          data: {
            hsCode: candidate.hsCode,
            hsCodeStatus: HsCodeStatus.VERIFIED,
            hsCodeSource: candidate.source,
            hsCodeConfidence: candidate.confidence,
            hsCodeReviewedByUserId: actor.id,
            hsCodeReviewedAt: now,
          },
        });
      }

      await this.audit.record(
        {
          organizationId,
          actorUserId: actor.id,
          action: 'product.hs_candidate_reviewed',
          entityType: 'product_hs_code_candidate',
          entityId: candidate.id,
          afterState: { hsCode: candidate.hsCode, reviewStatus: dto.reviewStatus },
          requestId: meta.requestId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return updatedCandidate;
    });
  }

  private async assertProductInOrg(organizationId: string, productId: string) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, organizationId, deletedAt: null },
      select: {
        id: true,
        status: true,
        unitPriceMin: true,
        unitPriceMax: true,
        leadTimeMinDays: true,
        leadTimeMaxDays: true,
      },
    });
    if (!product) {
      throw new NotFoundException('Product not found in this organization.');
    }
    return product;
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

  private validatePriceAndLeadRanges(
    minPrice?: string,
    maxPrice?: string,
    leadMin?: number,
    leadMax?: number,
  ): void {
    if (minPrice && maxPrice) {
      if (new Prisma.Decimal(minPrice).gt(new Prisma.Decimal(maxPrice))) {
        throw new BadRequestException('unitPriceMin must be <= unitPriceMax.');
      }
    }
    if (leadMin !== undefined && leadMax !== undefined && leadMin > leadMax) {
      throw new BadRequestException('leadTimeMinDays must be <= leadTimeMaxDays.');
    }
  }

  private buildOrderBy(
    sortBy: ListPublicProductsQueryDto['sortBy'],
    sortOrder: 'asc' | 'desc',
  ): Prisma.ProductOrderByWithRelationInput {
    switch (sortBy) {
      case 'name':
        return { name: sortOrder };
      case 'unitPriceMin':
        return { unitPriceMin: sortOrder };
      case 'moqQuantity':
        return { moqQuantity: sortOrder };
      default:
        return { createdAt: sortOrder };
    }
  }
}
