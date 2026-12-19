import { randomInt } from 'node:crypto';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OtpPurpose } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { SMS_SENDER, SmsSender } from './sms/sms-sender';

/**
 * FM-01 one-time code (FR-005, FR-008). A numeric code is generated, its hash stored with an
 * expiry, and the code itself sent to the destination through the SMS port. Verification
 * compares against the hash, honours the validity window and limits the number of attempts, so
 * a code cannot be guessed and cannot be used twice.
 */
@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(SMS_SENDER) private readonly sms: SmsSender,
  ) {}

  /** Generate, store and send a fresh code to the destination for the given purpose. */
  async issue(userId: string, purpose: OtpPurpose, destination: string): Promise<void> {
    const length = this.config.get<number>('OTP_LENGTH', 6);
    const ttlMinutes = this.config.get<number>('OTP_TTL_MINUTES', 10);
    const max = 10 ** length;
    const code = String(randomInt(0, max)).padStart(length, '0');

    await this.prisma.otpCode.create({
      data: {
        userId,
        purpose,
        codeHash: await argon2.hash(code, { type: argon2.argon2id }),
        expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
      },
    });

    await this.sms.send(
      destination,
      `Your Charity Connect code is ${code}. It expires in ${ttlMinutes} minutes.`,
    );
  }

  /**
   * Verify a submitted code for the purpose, consuming it on success. Throws on an expired,
   * exhausted, unknown or wrong code — always with the same message, so a caller cannot tell
   * a wrong code from a missing one.
   */
  async verify(userId: string, purpose: OtpPurpose, code: string): Promise<void> {
    const maxAttempts = this.config.get<number>('OTP_MAX_ATTEMPTS', 5);
    const record = await this.prisma.otpCode.findFirst({
      where: { userId, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    const invalid = new BadRequestException('The code is invalid or has expired.');
    if (!record || record.expiresAt < new Date() || record.attempts >= maxAttempts) throw invalid;

    const matches = await argon2.verify(record.codeHash, code);
    if (!matches) {
      await this.prisma.otpCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw invalid;
    }

    await this.prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
  }
}
