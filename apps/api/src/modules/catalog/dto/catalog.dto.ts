import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CapacityPeriod,
  ProductMediaType,
  ProductStatus,
  ReviewStatus,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto';

const DECIMAL_REGEX = /^\d+(\.\d{1,4})?$/;

export class ListPublicProductsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'IN' })
  @IsOptional()
  @Length(2, 2)
  @Matches(/^[A-Z]{2}$/)
  countryOfOriginCode?: string;

  @ApiPropertyOptional({ example: 'USD', description: 'Required when filtering by minPrice or maxPrice.' })
  @IsOptional()
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  currencyCode?: string;

  @ApiPropertyOptional({ example: '1.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  minPrice?: string;

  @ApiPropertyOptional({ example: '100.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  maxPrice?: string;

  @ApiPropertyOptional({ example: '500.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  maxMoq?: string;

  @ApiPropertyOptional({ enum: ['createdAt', 'name', 'unitPriceMin', 'moqQuantity'], default: 'createdAt' })
  @IsOptional()
  @IsIn(['createdAt', 'name', 'unitPriceMin', 'moqQuantity'])
  sortBy?: 'createdAt' | 'name' | 'unitPriceMin' | 'moqQuantity';
}

export class ListOrgProductsQueryDto extends ListPublicProductsQueryDto {
  @ApiPropertyOptional({ enum: ProductStatus })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;
}

export class CreateProductDto {
  @ApiProperty()
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  sku!: string;

  @ApiProperty({ maxLength: 220 })
  @IsString()
  @MinLength(2)
  @MaxLength(220)
  name!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  shortDescription?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  internationalDescription?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  keywords?: string[];

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitle?: string;

  @ApiPropertyOptional({ maxLength: 320 })
  @IsOptional()
  @IsString()
  @MaxLength(320)
  seoDescription?: string;

  @ApiProperty({ example: 'IN' })
  @Length(2, 2)
  @Matches(/^[A-Z]{2}$/)
  countryOfOriginCode!: string;

  @ApiProperty({ example: '100.0000' })
  @Matches(DECIMAL_REGEX)
  moqQuantity!: string;

  @ApiProperty({ example: 'PCS' })
  @IsString()
  @MaxLength(24)
  unitOfMeasureCode!: string;

  @ApiProperty({ example: 'USD' })
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  currencyCode!: string;

  @ApiPropertyOptional({ example: '10.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  unitPriceMin?: string;

  @ApiPropertyOptional({ example: '15.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  unitPriceMax?: string;

  @ApiPropertyOptional({ example: '50000.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  productionCapacityQty?: string;

  @ApiPropertyOptional({ enum: CapacityPeriod })
  @IsOptional()
  @IsEnum(CapacityPeriod)
  productionCapacityPeriod?: CapacityPeriod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  leadTimeMinDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  leadTimeMaxDays?: number;
}

export class UpdateProductDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ maxLength: 220 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(220)
  name?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  shortDescription?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  internationalDescription?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  keywords?: string[];

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  seoTitle?: string;

  @ApiPropertyOptional({ maxLength: 320 })
  @IsOptional()
  @IsString()
  @MaxLength(320)
  seoDescription?: string;

  @ApiPropertyOptional({ example: '100.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  moqQuantity?: string;

  @ApiPropertyOptional({ example: '10.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  unitPriceMin?: string;

  @ApiPropertyOptional({ example: '15.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  unitPriceMax?: string;

  @ApiPropertyOptional({ example: '50000.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  productionCapacityQty?: string;

  @ApiPropertyOptional({ enum: CapacityPeriod })
  @IsOptional()
  @IsEnum(CapacityPeriod)
  productionCapacityPeriod?: CapacityPeriod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  leadTimeMinDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  leadTimeMaxDays?: number;
}

export class ProductSpecItemDto {
  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  groupName?: string;

  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  specKey!: string;

  @ApiProperty({ maxLength: 500 })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  specValue!: string;

  @ApiPropertyOptional({ maxLength: 24 })
  @IsOptional()
  @IsString()
  @MaxLength(24)
  unitOfMeasureCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;
}

export class ReplaceProductSpecsDto {
  @ApiProperty({ type: [ProductSpecItemDto] })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ProductSpecItemDto)
  specifications!: ProductSpecItemDto[];
}

export class AddProductMediaDto {
  @ApiProperty()
  @IsUUID()
  fileAssetId!: string;

  @ApiProperty({ enum: ProductMediaType })
  @IsEnum(ProductMediaType)
  mediaType!: ProductMediaType;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  altText?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class AddProductCertificateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  fileAssetId?: string;

  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  certificateType!: string;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  certificateNumber?: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  issuingBody?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issuedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class CreatePackagingDto {
  @ApiProperty({ maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  packagingType!: string;

  @ApiProperty({ example: '25.0000' })
  @Matches(DECIMAL_REGEX)
  unitsPerPackage!: string;

  @ApiProperty({ example: 'PCS' })
  @IsString()
  @MaxLength(24)
  unitOfMeasureCode!: string;

  @ApiPropertyOptional({ example: '12.5000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  netWeightKg?: string;

  @ApiPropertyOptional({ example: '13.2000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  grossWeightKg?: string;

  @ApiPropertyOptional({ example: '40.00' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  lengthCm?: string;

  @ApiPropertyOptional({ example: '30.00' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  widthCm?: string;

  @ApiPropertyOptional({ example: '25.00' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  heightCm?: string;

  @ApiPropertyOptional({ example: '0.0300' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  volumeCbm?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class PricingTierItemDto {
  @ApiProperty({ example: '100.0000' })
  @Matches(DECIMAL_REGEX)
  minQuantity!: string;

  @ApiPropertyOptional({ example: '999.0000' })
  @IsOptional()
  @Matches(DECIMAL_REGEX)
  maxQuantity?: string | null;

  @ApiProperty({ example: '4.5000' })
  @Matches(DECIMAL_REGEX)
  unitPrice!: string;

  @ApiProperty({ example: 'USD' })
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  currencyCode!: string;

  @ApiPropertyOptional({ example: 'FOB' })
  @IsOptional()
  @IsString()
  @MaxLength(8)
  incoterm?: string;
}

export class ReplacePricingTiersDto {
  @ApiProperty({ type: [PricingTierItemDto] })
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => PricingTierItemDto)
  tiers!: PricingTierItemDto[];
}

export class CreateHsCodeCandidateDto {
  @ApiProperty({ example: '520932' })
  @Matches(/^[0-9]{4,12}$/)
  hsCode!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceReference?: string;
}

export class ReviewHsCodeCandidateDto {
  @ApiProperty({ enum: [ReviewStatus.APPROVED, ReviewStatus.REJECTED] })
  @IsIn([ReviewStatus.APPROVED, ReviewStatus.REJECTED])
  reviewStatus!: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNotes?: string;
}
