import { LoggerService } from '@nestjs/common';
import pino, { Logger, LoggerOptions } from 'pino';

export const REDACTED_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'req.headers["x-service-signature"]',
  'res.headers["set-cookie"]',
  'password',
  'passwordHash',
  'newPassword',
  'currentPassword',
  'token',
  'accessToken',
  'refreshToken',
  'secret',
  'apiKey',
  'databaseUrl',
  'DIRECT_URL',
  'DATABASE_URL',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'S3_SECRET_KEY',
  'SMTP_PASSWORD',
  'BREVO_API_KEY',
  '["api-key"]',
  'req.headers["api-key"]',
  'AI_SERVICE_SHARED_SECRET',
  '*.password',
  '*.passwordHash',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
  '*.apiKey',
  '*.authorization',
] as const;

export function createPinoLogger(options: { level?: string; service?: string } = {}): Logger {
  const pinoOptions: LoggerOptions = {
    level: options.level ?? process.env.LOG_LEVEL ?? 'info',
    base: {
      service: options.service ?? process.env.APP_NAME ?? 'nbk-globaltrade-api',
      env: process.env.NODE_ENV ?? 'development',
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
      paths: [...REDACTED_PATHS],
      censor: '[REDACTED]',
    },
  };
  return pino(pinoOptions);
}

export class StructuredLoggerService implements LoggerService {
  private readonly logger: Logger;

  constructor(logger?: Logger) {
    this.logger = logger ?? createPinoLogger();
  }

  get raw(): Logger {
    return this.logger;
  }

  log(message: unknown, context?: string): void {
    this.write('info', message, context);
  }

  error(message: unknown, trace?: string, context?: string): void {
    if (message instanceof Error) {
      this.logger.error({ context, err: { name: message.name, message: message.message, stack: message.stack }, trace }, message.message);
      return;
    }
    this.logger.error({ context, trace }, typeof message === 'string' ? message : JSON.stringify(message));
  }

  warn(message: unknown, context?: string): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.write('trace', message, context);
  }

  private write(level: 'info' | 'warn' | 'debug' | 'trace', message: unknown, context?: string): void {
    if (typeof message === 'object' && message !== null) {
      this.logger[level]({ context, ...(message as Record<string, unknown>) });
      return;
    }
    this.logger[level]({ context }, String(message));
  }
}
