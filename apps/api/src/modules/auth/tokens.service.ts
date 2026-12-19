import { createHash, randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { AccessTokenPayload, AuthenticatedUser } from '../../common/auth/jwt-payload';
import { PrismaService } from '../../prisma/prisma.service';

/** Parse a duration such as '15m', '1h', '30d' into milliseconds. */
function durationMs(value: string): number {
  const match = /^(\d+)\s*([smhd])$/.exec(value.trim());
  if (!match) throw new Error(`Unrecognised duration: ${value}`);
  const n = Number(match[1]);
  const unit = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2]]!;
  return n * unit;
}

/** A refresh token as issued: the raw value the client keeps, never stored server-side. */
export interface IssuedRefreshToken {
  token: string;
  expiresAt: Date;
}

/**
 * FM-01 token issuance (FR-006, FR-007). The access token is a short-lived JWT carrying the
 * identity. The refresh token is an opaque high-entropy string; only its SHA-256 hash is
 * stored, so a database leak does not yield a usable token, and it can be revoked per device by
 * updating its row — on sign-out, on pass-phrase change and on suspension.
 */
@Injectable()
export class TokensService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /** Sign a short-lived access token (secret and lifetime come from SecurityModule). */
  issueAccessToken(user: AuthenticatedUser): string {
    const payload: AccessTokenPayload = { sub: user.id, role: user.role, locale: user.locale };
    return this.jwt.sign(payload);
  }

  /** Create and store a refresh token bound to an optional device label; return the raw value. */
  async issueRefreshToken(userId: string, deviceLabel?: string): Promise<IssuedRefreshToken> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(
      Date.now() + durationMs(this.config.getOrThrow<string>('JWT_REFRESH_TTL')),
    );
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash: this.hash(token), deviceLabel: deviceLabel ?? null, expiresAt },
    });
    return { token, expiresAt };
  }

  /**
   * Exchange a valid refresh token for a new one, revoking the old (rotation). Returns the
   * owning user id so the caller can issue a matching access token. Rejects a revoked, expired
   * or unknown token.
   */
  async rotateRefreshToken(
    rawToken: string,
  ): Promise<{ userId: string; refresh: IssuedRefreshToken }> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hash(rawToken) },
    });
    if (!record || record.revokedAt !== null || record.expiresAt < new Date()) {
      throw new UnauthorizedException('The refresh token is invalid or has expired.');
    }
    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date(), lastUsedAt: new Date() },
    });
    const refresh = await this.issueRefreshToken(record.userId, record.deviceLabel ?? undefined);
    return { userId: record.userId, refresh };
  }

  /** Revoke a single refresh token (sign-out). Unknown or already-revoked tokens are ignored. */
  async revokeRefreshToken(rawToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hash(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /**
   * Revoke every active refresh token for an account (pass-phrase change, suspension). Accepts a
   * transaction client so the revocation shares the transaction of the change that caused it.
   */
  async revokeAllForUser(userId: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    await client.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
