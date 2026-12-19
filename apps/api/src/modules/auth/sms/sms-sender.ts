import { Logger } from '@nestjs/common';

/** Injection token for the SMS driver, so the gateway can be swapped without touching callers. */
export const SMS_SENDER = Symbol('SMS_SENDER');

/**
 * The one-time-code delivery port (Chapter 4 §4.2.1.1). FM-01 depends on this interface, not on
 * any particular gateway; a real provider (AfroMessage, Twilio) is a later driver selected by
 * SMS_PROVIDER. The platform holds no provider logic beyond sending a short message.
 */
export interface SmsSender {
  send(to: string, message: string): Promise<void>;
}

/**
 * Development driver: writes the message to the server log instead of sending it, so the team
 * can register and verify without a live gateway or spending credit. Never used in production.
 */
export class ConsoleSmsSender implements SmsSender {
  private readonly logger = new Logger('ConsoleSmsSender');

  send(to: string, message: string): Promise<void> {
    this.logger.log(`SMS to ${to}: ${message}`);
    return Promise.resolve();
  }
}
