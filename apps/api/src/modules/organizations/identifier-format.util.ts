import { IdentifierType } from '@prisma/client';

/**
 * Country-specific identifier FORMAT validation only.
 *
 * IMPORTANT: Format validation DOES NOT constitute official government
 * verification of GST, VAT, IEC, EIN, or company registration numbers.
 */
export function validateIdentifierFormat(
  type: IdentifierType,
  countryCode: string,
  rawValue: string,
): { normalized: string; valid: boolean; message?: string } {
  const normalized = rawValue.trim().toUpperCase().replace(/\s+/g, '');

  if (type === IdentifierType.GST && countryCode === 'IN') {
    const ok = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(normalized);
    return {
      normalized,
      valid: ok,
      ...(ok ? {} : { message: 'Indian GSTIN must match 15-character alphanumeric format.' }),
    };
  }

  if (type === IdentifierType.IEC && countryCode === 'IN') {
    const ok = /^[A-Z0-9]{10}$/.test(normalized);
    return {
      normalized,
      valid: ok,
      ...(ok ? {} : { message: 'Indian IEC number must be exactly 10 alphanumeric characters.' }),
    };
  }

  if (type === IdentifierType.EIN && countryCode === 'US') {
    const ok = /^[0-9]{2}-?[0-9]{7}$/.test(normalized);
    return {
      normalized,
      valid: ok,
      ...(ok ? {} : { message: 'US EIN must match XX-XXXXXXX format.' }),
    };
  }

  if (type === IdentifierType.VAT && countryCode === 'DE') {
    const ok = /^DE[0-9]{9}$/.test(normalized);
    return {
      normalized,
      valid: ok,
      ...(ok ? {} : { message: 'German VAT ID must match DE followed by 9 digits.' }),
    };
  }

  return { normalized, valid: normalized.length >= 2 && normalized.length <= 100 };
}
