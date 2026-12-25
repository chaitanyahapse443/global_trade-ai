import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StructuredLoggerService } from '../../common/logging/structured-logger.service';
import { BrevoHttpsEmailAdapter } from './brevo-https-email.adapter';

describe('BrevoHttpsEmailAdapter', () => {
  const logger = {
    raw: { info: jest.fn(), error: jest.fn() },
    error: jest.fn(),
  } as unknown as StructuredLoggerService;

  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('throws 503 when BREVO_API_KEY is missing', async () => {
    const config = { get: jest.fn((_k: string, d?: string) => (d === undefined ? '' : d)) } as unknown as ConfigService;
    const adapter = new BrevoHttpsEmailAdapter(config, logger);
    await expect(
      adapter.send({ to: 'a@example.test', subject: 'Test', text: 'Body' }),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('sends transactional email via Brevo HTTPS v3 API', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messageId: '<brevo-123>' }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const config = {
      get: jest.fn((key: string, fallback?: string) => {
        if (key === 'BREVO_API_KEY') return 'xkeysib-test-placeholder';
        if (key === 'SMTP_FROM_ADDRESS') return 'no-reply@example.test';
        if (key === 'BREVO_SENDER_NAME') return 'NBK Test';
        return fallback;
      }),
    } as unknown as ConfigService;

    const adapter = new BrevoHttpsEmailAdapter(config, logger);
    const res = await adapter.send({
      to: 'team@example.test',
      subject: 'Verify',
      text: 'Hello',
    });

    expect(res.messageId).toBe('<brevo-123>');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.brevo.com/v3/smtp/email',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'api-key': 'xkeysib-test-placeholder' }),
      }),
    );
  });

  it('fails safely with 503 on non-2xx provider response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as unknown as typeof fetch;
    const config = {
      get: jest.fn((key: string, fallback?: string) =>
        key === 'BREVO_API_KEY' ? 'bad-key' : fallback,
      ),
    } as unknown as ConfigService;

    const adapter = new BrevoHttpsEmailAdapter(config, logger);
    await expect(
      adapter.send({ to: 'a@example.test', subject: 'Hi', text: 'Test' }),
    ).rejects.toThrow(ServiceUnavailableException);
  });
});
