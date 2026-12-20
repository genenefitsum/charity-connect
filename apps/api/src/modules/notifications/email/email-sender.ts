import { Logger } from '@nestjs/common';

/** Injection token for the email driver, so the transport can be swapped without touching callers. */
export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

/** One electronic-mail message. Body is plain text; the platform sends no tracking markup. */
export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
}

/**
 * The electronic-mail delivery port (FM-18). Callers depend on this interface, not on a
 * transport; a real SMTP driver is a later addition selected by configuration.
 */
export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/**
 * Development driver: writes the message to the server log instead of sending it, so the team
 * can see outcome notices without an SMTP account. Never used in production.
 */
export class ConsoleEmailSender implements EmailSender {
  private readonly logger = new Logger('ConsoleEmailSender');

  send(message: EmailMessage): Promise<void> {
    this.logger.log(`Email to ${message.to} — ${message.subject}: ${message.body}`);
    return Promise.resolve();
  }
}
