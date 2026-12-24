import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  VerificationDecision,
  VerificationDocumentType,
  VerificationStatus,
  VerificationType,
} from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateVerificationDto {
  @ApiProperty({ enum: VerificationType })
  @IsEnum(VerificationType)
  verificationType!: VerificationType;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class AttachVerificationDocumentDto {
  @ApiProperty()
  @IsUUID()
  fileAssetId!: string;

  @ApiProperty({ enum: VerificationDocumentType })
  @IsEnum(VerificationDocumentType)
  documentType!: VerificationDocumentType;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  documentNumber?: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  issuedBy?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  issuedAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class CreateBankReferenceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  verificationId?: string;

  @ApiProperty({ maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  providerName!: string;

  @ApiProperty({ maxLength: 160, description: 'Safe external provider reference token ONLY.' })
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  providerReferenceId!: string;

  @ApiProperty({ maxLength: 160 })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  accountHolderName!: string;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  bankName?: string;

  @ApiProperty({ example: 'IN' })
  @IsString()
  @Length(2, 2)
  @Matches(/^[A-Z]{2}$/)
  countryCode!: string;

  @ApiProperty({ example: 'USD' })
  @IsString()
  @Length(3, 3)
  @Matches(/^[A-Z]{3}$/)
  currencyCode!: string;

  @ApiPropertyOptional({ example: '1234', description: 'Last 4 digits ONLY (never full account).' })
  @IsOptional()
  @Matches(/^[0-9]{4}$/)
  accountLast4?: string;
}

export class ReviewVerificationDto {
  @ApiProperty({ enum: VerificationDecision })
  @IsEnum(VerificationDecision)
  decision!: VerificationDecision;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  rationale?: string;

  @ApiPropertyOptional({ enum: VerificationStatus, description: 'Optional move to UNDER_REVIEW.' })
  @IsOptional()
  @IsEnum(VerificationStatus)
  targetStatus?: VerificationStatus;
}
