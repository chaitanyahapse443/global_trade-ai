import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StructuredLoggerService } from '../common/logging/structured-logger.service';
import { BrevoHttpsEmailAdapter } from './email/brevo-https-email.adapter';
import { EMAIL_SENDER_PORT } from './email/email.port';
import { SmtpEmailAdapter } from './email/smtp-email.adapter';

/**
 * Integration boundary module (Member 1).
 * - EMAIL_PROVIDER=smtp  -> local Mailpit / standard SMTP relay (default)
 * - EMAIL_PROVIDER=brevo -> Brevo HTTPS API v3 (port 443; works on Render Free)
 */
@Global()
@Module({
  providers: [
    {
      provide: EMAIL_SENDER_PORT,
      inject: [ConfigService, StructuredLoggerService],
      useFactory: (config: ConfigService, logger: StructuredLoggerService) => {
        const provider = config.get<string>('EMAIL_PROVIDER', 'smtp');
        if (provider === 'brevo') {
          return new BrevoHttpsEmailAdapter(config, logger);
        }
        return new SmtpEmailAdapter(config, logger);
      },
    },
  ],
  exports: [EMAIL_SENDER_PORT],
})
export class IntegrationsModule {}
