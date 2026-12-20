import { Inject, Injectable } from '@nestjs/common';
import { NotificationChannel, NotificationKind, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { EMAIL_SENDER, EmailSender } from './email/email-sender';

/** A message to raise for one recipient across one or more channels. */
export interface NotifyParams {
  recipientId: string;
  kind: NotificationKind;
  payload: Prisma.InputJsonValue;
  channels?: NotificationChannel[];
  /** When an EMAIL channel is requested, the message to send; omitted channels are ignored. */
  email?: { to: string; subject: string; body: string } | null;
}

/**
 * FM-18 (in-app and electronic mail for P3). Records one row per channel in `notifications` so
 * an unread count can be read without asking the channel, and sends the electronic mail through
 * the email port. Push and the digest arrive in P5; this service is the one place a message is
 * raised, so later channels attach here without touching callers.
 */
@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_SENDER) private readonly email: EmailSender,
  ) {}

  async notify(params: NotifyParams): Promise<void> {
    const channels = params.channels ?? [NotificationChannel.IN_APP];

    for (const channel of channels) {
      let deliveredAt: Date | null = channel === NotificationChannel.IN_APP ? new Date() : null;
      if (channel === NotificationChannel.EMAIL && params.email) {
        await this.email.send(params.email);
        deliveredAt = new Date();
      }
      await this.prisma.notification.create({
        data: {
          recipientId: params.recipientId,
          kind: params.kind,
          payload: params.payload,
          channel,
          deliveredAt,
        },
      });
    }
  }
}
