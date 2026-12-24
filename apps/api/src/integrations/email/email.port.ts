export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSendResult {
  messageId: string;
  accepted: string[];
}

export const EMAIL_SENDER_PORT = Symbol('EMAIL_SENDER_PORT');

/**
 * Email delivery port (implemented via SMTP/Mailpit in Phase 2).
 * Phase 3 can swap in SES/Postmark/Resend without changing callers.
 */
export interface EmailSenderPort {
  send(message: EmailMessage): Promise<EmailSendResult>;
}
