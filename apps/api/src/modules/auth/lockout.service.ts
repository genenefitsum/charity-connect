import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoginIdentifierType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * FM-01 sign-in lockout (FR-011). Counts consecutive failures per telephone number and per
 * network address, independently, and imposes a temporary lock once the threshold is reached.
 * Held in the database so the lock survives the process restarts of shared hosting (ADR 0002).
 */
@Injectable()
export class LockoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Throw 429 if either axis (number or address) is currently locked. */
  async assertNotLocked(type: LoginIdentifierType, identifier: string): Promise<void> {
    const row = await this.prisma.loginAttempt.findUnique({
      where: { identifierType_identifier: { identifierType: type, identifier } },
    });
    if (row?.lockedUntil && row.lockedUntil > new Date()) {
      throw new HttpException(
        'Too many failed attempts. Try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /** Record a failed attempt; lock the identifier once the configured threshold is reached. */
  async recordFailure(type: LoginIdentifierType, identifier: string): Promise<void> {
    const max = this.config.get<number>('LOGIN_MAX_ATTEMPTS', 5);
    const lockMinutes = this.config.get<number>('LOGIN_LOCK_MINUTES', 15);

    const existing = await this.prisma.loginAttempt.findUnique({
      where: { identifierType_identifier: { identifierType: type, identifier } },
    });
    const failedCount = (existing?.failedCount ?? 0) + 1;
    const locked = failedCount >= max;

    await this.prisma.loginAttempt.upsert({
      where: { identifierType_identifier: { identifierType: type, identifier } },
      update: {
        failedCount: locked ? 0 : failedCount,
        lockedUntil: locked
          ? new Date(Date.now() + lockMinutes * 60_000)
          : (existing?.lockedUntil ?? null),
      },
      create: { identifierType: type, identifier, failedCount },
    });
  }

  /** Clear the counter and any lock after a successful sign-in. */
  async recordSuccess(type: LoginIdentifierType, identifier: string): Promise<void> {
    await this.prisma.loginAttempt.deleteMany({
      where: { identifierType: type, identifier },
    });
  }
}
