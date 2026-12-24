import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PricingTierItemDto } from './dto/catalog.dto';

/**
 * Validates exact Decimal pricing tiers for a product:
 * - minQuantity > 0
 * - maxQuantity >= minQuantity when provided
 * - unitPrice >= 0
 * - No overlapping quantity ranges within the same (currencyCode, incoterm) group
 */
export function validatePricingTiers(tiers: PricingTierItemDto[]): void {
  const groups = new Map<string, Array<{ min: Prisma.Decimal; max: Prisma.Decimal | null }>>();

  for (const tier of tiers) {
    const min = new Prisma.Decimal(tier.minQuantity);
    const max = tier.maxQuantity ? new Prisma.Decimal(tier.maxQuantity) : null;
    const price = new Prisma.Decimal(tier.unitPrice);

    if (min.lte(0)) {
      throw new BadRequestException('Pricing tier minQuantity must be greater than zero.');
    }
    if (price.lt(0)) {
      throw new BadRequestException('Pricing tier unitPrice must be non-negative.');
    }
    if (max && max.lt(min)) {
      throw new BadRequestException('Pricing tier maxQuantity must be >= minQuantity.');
    }

    const key = `${tier.currencyCode}|${tier.incoterm?.toUpperCase() ?? ''}`;
    const list = groups.get(key) ?? [];
    list.push({ min, max });
    groups.set(key, list);
  }

  for (const [groupKey, ranges] of groups.entries()) {
    const sorted = [...ranges].sort((a, b) => a.min.comparedTo(b.min));
    for (let i = 0; i < sorted.length - 1; i++) {
      const current = sorted[i];
      const next = sorted[i + 1];
      // Unbounded max overlaps any subsequent range; bounded max overlaps if current.max >= next.min
      if (current.max === null || current.max.gte(next.min)) {
        throw new BadRequestException(
          `Overlapping pricing tier quantity ranges detected for ${groupKey.replace('|', ' ')}.`,
        );
      }
    }
  }
}
