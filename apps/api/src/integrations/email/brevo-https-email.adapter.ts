import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StructuredLoggerService } from '../../common/logging/structured-logger.service';
import { EmailMessage, EmailSendResult, EmailSenderPort } from './email.port';

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

/**
 * Minimal HTTPS transactional email adapter for Brevo API v3 (port 443).
 *
 * Used on hosts like Render Free where outbound SMTP ports 25, 465, and 587
 * are blocked. Preserves zero extra dependencies via Node 22 built-in fetch.
 */
@Injectable()
export class BrevoHttpsEmailAdapter implements EmailSenderPort {
  private readonly apiKey: string;
  private readonly senderEmail: string;
  private readonly senderName: string;

  constructor(
    config: ConfigService,
    private readonly logger: StructuredLoggerService,
  ) {
    this.apiKey = config.get<string>('BREVO_API_KEY', '').trim();
    this.senderEmail = config.get<string>('SMTP_FROM_ADDRESS', 'no-reply@nbk-globaltrade.local');
    this.senderName = config.get<string>('BREVO_SENDER_NAME', 'NBK GlobalTrade.ai');
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (!this.apiKey) {
      throw new ServiceUnavailableException(
        'Email delivery service is not configured (missing BREVO_API_KEY).',
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetch(BREVO_ENDPOINT, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': this.apiKey,
        },
        body: JSON.stringify({
          sender: { name: this.senderName, email: this.senderEmail },
          to: [{ email: message.to }],
          subject: message.subject,
          textContent: message.text,
          ...(message.html ? { htmlContent: message.html } : {}),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        // Log status only — never log API keys or full provider payloads containing PII
        this.logger.raw.error(
          { statusCode: response.status, provider: 'brevo' },
          'brevo_email_rejected',
        );
        throw new ServiceUnavailableException('Email delivery service rejected the request.');
      }

      const data = (await response.json()) as { messageId?: string };
      const messageId = data.messageId ?? 'brevo-accepted';
      this.logger.raw.info({ messageId, provider: 'brevo' }, 'email_dispatched');

      return { messageId, accepted: [message.to] };
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      this.logger.error(error, undefined, 'BrevoHttpsEmailAdapter');
      throw new ServiceUnavailableException('Email delivery service is currently unavailable.');
    } finally {
      clearTimeout(timeout);
    }
  }
}
