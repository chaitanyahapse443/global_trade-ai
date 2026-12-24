import { Writable } from 'node:stream';
import pino from 'pino';
import { REDACTED_PATHS } from './structured-logger.service';

describe('StructuredLogger redaction', () => {
  it('redacts sensitive secrets from log payloads', () => {
    const chunks: string[] = [];
    const sink = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk.toString());
        callback();
      },
    });

    const logger = pino(
      {
        redact: { paths: [...REDACTED_PATHS], censor: '[REDACTED]' },
      },
      sink,
    );

    logger.info({
      password: 'super-secret-password',
      token: 'jwt-secret-token',
      nested: { apiKey: 'my-secret-key' },
      req: { headers: { authorization: 'Bearer abc.def.ghi' } },
      safeField: 'visible',
    });

    const line = JSON.parse(chunks.join('')) as Record<string, unknown>;
    expect(line.password).toBe('[REDACTED]');
    expect(line.token).toBe('[REDACTED]');
    expect((line.nested as Record<string, unknown>).apiKey).toBe('[REDACTED]');
    expect(((line.req as Record<string, unknown>).headers as Record<string, unknown>).authorization).toBe(
      '[REDACTED]',
    );
    expect(line.safeField).toBe('visible');
  });
});
