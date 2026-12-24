import { BadRequestException } from '@nestjs/common';
import { validatePricingTiers } from './pricing-validation.util';

describe('validatePricingTiers', () => {
  it('accepts contiguous non-overlapping tiers', () => {
    expect(() =>
      validatePricingTiers([
        { minQuantity: '100.0000', maxQuantity: '499.0000', unitPrice: '5.0000', currencyCode: 'USD', incoterm: 'FOB' },
        { minQuantity: '500.0000', maxQuantity: null, unitPrice: '4.2500', currencyCode: 'USD', incoterm: 'FOB' },
      ]),
    ).not.toThrow();
  });

  it('rejects overlapping ranges in same currency/incoterm', () => {
    expect(() =>
      validatePricingTiers([
        { minQuantity: '100.0000', maxQuantity: '500.0000', unitPrice: '5.0000', currencyCode: 'USD', incoterm: 'FOB' },
        { minQuantity: '400.0000', maxQuantity: '900.0000', unitPrice: '4.5000', currencyCode: 'USD', incoterm: 'FOB' },
      ]),
    ).toThrow(BadRequestException);
  });

  it('rejects an unbounded tier followed by another tier in same group', () => {
    expect(() =>
      validatePricingTiers([
        { minQuantity: '100.0000', maxQuantity: null, unitPrice: '5.0000', currencyCode: 'USD', incoterm: 'CIF' },
        { minQuantity: '500.0000', maxQuantity: '1000.0000', unitPrice: '4.0000', currencyCode: 'USD', incoterm: 'CIF' },
      ]),
    ).toThrow(BadRequestException);
  });

  it('allows identical quantity ranges across different currencies', () => {
    expect(() =>
      validatePricingTiers([
        { minQuantity: '100.0000', maxQuantity: '500.0000', unitPrice: '5.0000', currencyCode: 'USD', incoterm: 'FOB' },
        { minQuantity: '100.0000', maxQuantity: '500.0000', unitPrice: '4.6000', currencyCode: 'EUR', incoterm: 'FOB' },
      ]),
    ).not.toThrow();
  });

  it('rejects zero minQuantity and negative unitPrice', () => {
    expect(() =>
      validatePricingTiers([
        { minQuantity: '0', maxQuantity: '10', unitPrice: '1.00', currencyCode: 'USD' },
      ]),
    ).toThrow(BadRequestException);
    expect(() =>
      validatePricingTiers([
        { minQuantity: '1', maxQuantity: '10', unitPrice: '-1.00', currencyCode: 'USD' },
      ]),
    ).toThrow(BadRequestException);
  });
});
