import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';
import { StructuredLoggerService } from '../../common/logging/structured-logger.service';
import { EmailMessage, EmailSendResult, EmailSenderPort } from './email.port';

@Injectable()
export class SmtpEmailAdapter implements EmailSenderPort {
  private readonly transporter: Transporter;
  private readonly fromAddress: string;

  constructor(
    config: ConfigService,
    private readonly logger: StructuredLoggerService,
  ) {
    const host = config.get<string>('SMTP_HOST', '127.0.0.1');
    const port = config.get<number>('SMTP_PORT', 1025);
    const secure = config.get<boolean>('SMTP_SECURE', false);
    const user = config.get<string>('SMTP_USER', '');
    const pass = config.get<string>('SMTP_PASSWORD', '');
    this.fromAddress = config.get<string>('SMTP_FROM_ADDRESS', 'no-reply@nbk-globaltrade.local');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      ...(user ? { auth: { user, pass } } : {}),
    });
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    try {
      const info = await this.transporter.sendMail({
        from: this.fromAddress,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });

      this.logger.raw.info(
        { messageId: info.messageId, subject: message.subject },
        'email_dispatched',
      );

      return {
        messageId: info.messageId,
        accepted: (info.accepted ?? []).map((item) => String(item)),
      };
    } catch (error) {
      this.logger.error(error, undefined, 'SmtpEmailAdapter');
      throw new ServiceUnavailableException('Email delivery service is currently unavailable.');
    }
  }
}
