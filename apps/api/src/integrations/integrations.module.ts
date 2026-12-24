import { Global, Module } from '@nestjs/common';
import { EMAIL_SENDER_PORT } from './email/email.port';
import { SmtpEmailAdapter } from './email/smtp-email.adapter';

/**
 * Integration boundary module (Member 1).
 * Phase 2: SMTP/Mailpit email adapter implemented for verification, reset, and
 * invitation flows. S3 presigned storage & AI service HTTP clients remain
 * interface contracts (see integrations/storage and integrations/ai).
 */
@Global()
@Module({
  providers: [
    {
      provide: EMAIL_SENDER_PORT,
      useClass: SmtpEmailAdapter,
    },
  ],
  exports: [EMAIL_SENDER_PORT],
})
export class IntegrationsModule {}
