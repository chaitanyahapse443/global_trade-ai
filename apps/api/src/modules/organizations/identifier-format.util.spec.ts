import { IdentifierType } from '@prisma/client';
import { validateIdentifierFormat } from './identifier-format.util';

describe('validateIdentifierFormat', () => {
  it('validates Indian GSTIN format', () => {
    expect(validateIdentifierFormat(IdentifierType.GST, 'IN', '29ABCDE1234F1Z5').valid).toBe(true);
    expect(validateIdentifierFormat(IdentifierType.GST, 'IN', 'INVALID-GST').valid).toBe(false);
  });

  it('validates Indian IEC format', () => {
    expect(validateIdentifierFormat(IdentifierType.IEC, 'IN', '0123456789').valid).toBe(true);
    expect(validateIdentifierFormat(IdentifierType.IEC, 'IN', '12345').valid).toBe(false);
  });

  it('validates German VAT and US EIN formats', () => {
    expect(validateIdentifierFormat(IdentifierType.VAT, 'DE', 'DE123456789').valid).toBe(true);
    expect(validateIdentifierFormat(IdentifierType.VAT, 'DE', 'FR123').valid).toBe(false);
    expect(validateIdentifierFormat(IdentifierType.EIN, 'US', '12-3456789').valid).toBe(true);
    expect(validateIdentifierFormat(IdentifierType.EIN, 'US', '12-34').valid).toBe(false);
  });
});
