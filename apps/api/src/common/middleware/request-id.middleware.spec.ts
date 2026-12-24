import { resolveRequestId } from './request-id.middleware';

describe('resolveRequestId', () => {
  it('preserves a valid incoming request ID', () => {
    expect(resolveRequestId('req_12345678-abcd')).toBe('req_12345678-abcd');
  });

  it('generates a UUID when header is missing or unsafe', () => {
    const generatedFromMissing = resolveRequestId(undefined);
    const generatedFromInvalid = resolveRequestId('bad id with spaces / <script>');
    expect(generatedFromMissing).toMatch(/^[0-9a-f-]{36}$/i);
    expect(generatedFromInvalid).toMatch(/^[0-9a-f-]{36}$/i);
  });
});
