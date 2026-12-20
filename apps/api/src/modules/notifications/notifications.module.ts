import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NotificationsRepository } from './notifications.repository';
import { ConsoleEmailSender, EMAIL_SENDER, EmailSender } from './email/email-sender';

/**
 * FM-18 Notifications and Alerts (FR-175 to FR-187). Specification: Chapter 3, Table 3.18.
 *
 * Global, so any module that raises a message (verification outcomes, confirmations, reminders)
 * injects the one NotificationsService. The email transport is chosen by SMTP configuration;
 * `console` is the development default (a real SMTP driver is a later addition).
 */
@Global()
@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsRepository,
    {
      provide: EMAIL_SENDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): EmailSender => {
        const host = config.get<string>('SMTP_HOST');
        // Only the console driver exists today; SMTP wiring lands with a real account.
        void host;
        return new ConsoleEmailSender();
      },
    },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
