import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AccountStatus, LoginIdentifierType, OtpPurpose, User } from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AuditLogService } from '../../audit/audit-log.service';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthRepository } from './auth.repository';
import { LockoutService } from './lockout.service';
import { OtpService } from './otp.service';
import { PasswordService } from './password.service';
import { TokensService } from './tokens.service';
import { RegisterDto } from './dto/register.dto';
import { VerifyCodeDto } from './dto/verify-code.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/reset-password.dto';

/** The account as returned to a client: never the pass-phrase digest. */
export interface SafeUser {
  id: string;
  displayName: string;
  phoneNumber: string;
  email: string | null;
  role: UserRole;
  locale: string;
  status: AccountStatus;
  phoneVerified: boolean;
}

/** A signed-in session: the tokens plus the account they belong to. */
export interface Session {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: string;
  user: SafeUser;
}

/**
 * FM-01 application layer (FR-001 to FR-013). Every rule of registration, verification,
 * sign-in, token lifecycle and profile lives here; the controller only validates shape and
 * delegates. Sign-in and every change to account standing are written to the audit log (I-7).
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly repo: AuthRepository,
    private readonly passwords: PasswordService,
    private readonly otp: OtpService,
    private readonly tokens: TokensService,
    private readonly lockout: LockoutService,
    private readonly audit: AuditLogService,
    private readonly prisma: PrismaService,
  ) {}

  private safe(user: User): SafeUser {
    return {
      id: user.id,
      displayName: user.displayName,
      phoneNumber: user.phoneNumber,
      email: user.email,
      role: user.role as unknown as UserRole,
      locale: user.locale,
      status: user.status,
      phoneVerified: user.phoneVerifiedAt !== null,
    };
  }

  private identity(user: User): AuthenticatedUser {
    return { id: user.id, role: user.role as unknown as UserRole, locale: user.locale };
  }

  /** FR-002, FR-003, FR-004, FR-005: create a donor account and send the verification code. */
  async register(dto: RegisterDto, ipAddress?: string): Promise<{ userId: string }> {
    if (await this.repo.findByPhoneNumber(dto.phoneNumber)) {
      throw new ConflictException('An account with this telephone number already exists.');
    }
    if (dto.email && (await this.repo.findByEmail(dto.email))) {
      throw new ConflictException('An account with this email address already exists.');
    }
    this.passwords.assertStrong(dto.password);

    const user = await this.repo.createDonorAccount({
      displayName: dto.displayName,
      phoneNumber: dto.phoneNumber,
      email: dto.email ?? null,
      passwordHash: await this.passwords.hash(dto.password),
      locale: dto.locale ?? 'am-ET',
      anonymousByDefault: dto.anonymousByDefault ?? false,
    });

    await this.otp.issue(user.id, OtpPurpose.PHONE_VERIFICATION, user.phoneNumber);
    await this.audit.record({
      actorId: user.id,
      action: 'account.registered',
      targetType: 'user',
      targetId: user.id,
      afterValue: { role: user.role, phoneVerified: false },
      ipAddress: ipAddress ?? null,
    });
    return { userId: user.id };
  }

  /** FR-005: accept the code and mark the number verified, activating sign-in. */
  async verifyCode(dto: VerifyCodeDto): Promise<{ verified: true }> {
    const user = await this.repo.findByPhoneNumber(dto.phoneNumber);
    if (!user) throw new UnauthorizedException('The code is invalid or has expired.');

    await this.otp.verify(user.id, OtpPurpose.PHONE_VERIFICATION, dto.code);
    await this.repo.markPhoneVerified(user.id);
    await this.audit.record({
      actorId: user.id,
      action: 'account.verified',
      targetType: 'user',
      targetId: user.id,
      afterValue: { phoneVerified: true },
    });
    return { verified: true };
  }

  /** FR-006, FR-007, FR-011: authenticate, throttle failures, issue a session. */
  async login(dto: LoginDto, ipAddress?: string): Promise<Session> {
    const ip = ipAddress ?? 'unknown';
    await this.lockout.assertNotLocked(LoginIdentifierType.PHONE_NUMBER, dto.phoneNumber);
    await this.lockout.assertNotLocked(LoginIdentifierType.IP_ADDRESS, ip);

    const user = await this.repo.findByPhoneNumber(dto.phoneNumber);
    const ok = user ? await this.passwords.verify(user.passwordHash, dto.password) : false;

    if (!user || !ok) {
      await this.lockout.recordFailure(LoginIdentifierType.PHONE_NUMBER, dto.phoneNumber);
      await this.lockout.recordFailure(LoginIdentifierType.IP_ADDRESS, ip);
      throw new UnauthorizedException('The telephone number or pass phrase is incorrect.');
    }
    if (user.phoneVerifiedAt === null) {
      throw new UnauthorizedException('Confirm your telephone number before signing in.');
    }
    if (user.status !== AccountStatus.ACTIVE) {
      throw new ForbiddenException('This account is not active.');
    }

    await this.lockout.recordSuccess(LoginIdentifierType.PHONE_NUMBER, dto.phoneNumber);
    await this.lockout.recordSuccess(LoginIdentifierType.IP_ADDRESS, ip);
    await this.repo.recordLogin(user.id);
    await this.audit.record({
      actorId: user.id,
      action: 'account.login',
      targetType: 'user',
      targetId: user.id,
      ipAddress: ipAddress ?? null,
    });

    return this.issueSession(user, dto.deviceLabel);
  }

  /** FR-006: exchange a refresh token for a fresh session (rotation). */
  async refresh(refreshToken: string): Promise<Session> {
    const { userId, refresh } = await this.tokens.rotateRefreshToken(refreshToken);
    const user = await this.repo.findById(userId);
    if (!user || user.status !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException('The session is no longer valid.');
    }
    return {
      accessToken: this.tokens.issueAccessToken(this.identity(user)),
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt.toISOString(),
      user: this.safe(user),
    };
  }

  /** FR-007: revoke a single refresh token at sign-out. */
  async logout(refreshToken: string): Promise<{ loggedOut: true }> {
    await this.tokens.revokeRefreshToken(refreshToken);
    return { loggedOut: true };
  }

  /** FR-010: change the pass phrase only after re-entering the one in force; revoke all tokens. */
  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ changed: true }> {
    const user = await this.repo.findById(userId);
    if (!user) throw new UnauthorizedException('Account not found.');
    if (!(await this.passwords.verify(user.passwordHash, dto.currentPassword))) {
      throw new UnauthorizedException('The current pass phrase is incorrect.');
    }
    this.passwords.assertStrong(dto.newPassword);
    const newHash = await this.passwords.hash(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { passwordHash: newHash } });
      await this.tokens.revokeAllForUser(userId, tx);
      await this.audit.record(
        {
          actorId: userId,
          action: 'account.password_changed',
          targetType: 'user',
          targetId: userId,
        },
        tx,
      );
    });
    return { changed: true };
  }

  /** FR-009: read the current profile. */
  async getProfile(userId: string): Promise<SafeUser> {
    const user = await this.repo.findById(userId);
    if (!user) throw new UnauthorizedException('Account not found.');
    return this.safe(user);
  }

  /** FR-009, FR-013: amend the profile; reject an email already held by another account. */
  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<SafeUser> {
    if (dto.email) {
      const existing = await this.repo.findByEmail(dto.email);
      if (existing && existing.id !== userId) {
        throw new ConflictException('An account with this email address already exists.');
      }
    }
    const updated = await this.repo.updateProfile(userId, dto);
    return this.safe(updated);
  }

  /** FR-012: deactivate the account; records retained, tokens revoked, profile withdrawn. */
  async deactivate(userId: string, ipAddress?: string): Promise<{ deactivated: true }> {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userId }, data: { status: AccountStatus.CLOSED } });
      await this.tokens.revokeAllForUser(userId, tx);
      await this.audit.record(
        {
          actorId: userId,
          action: 'account.deactivated',
          targetType: 'user',
          targetId: userId,
          afterValue: { status: AccountStatus.CLOSED },
          ipAddress: ipAddress ?? null,
        },
        tx,
      );
    });
    return { deactivated: true };
  }

  /** FR-008: request a reset code. Always reports success, so account existence is not leaked. */
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ sent: true }> {
    const user = await this.repo.findByPhoneNumber(dto.phoneNumber);
    if (user) {
      await this.otp.issue(user.id, OtpPurpose.PASSWORD_RESET, user.phoneNumber);
    }
    return { sent: true };
  }

  /** FR-008: set a new pass phrase against a valid reset code; revoke all tokens. */
  async resetPassword(dto: ResetPasswordDto): Promise<{ reset: true }> {
    const user = await this.repo.findByPhoneNumber(dto.phoneNumber);
    if (!user) throw new UnauthorizedException('The code is invalid or has expired.');
    await this.otp.verify(user.id, OtpPurpose.PASSWORD_RESET, dto.code);
    this.passwords.assertStrong(dto.newPassword);
    const newHash = await this.passwords.hash(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { passwordHash: newHash } });
      await this.tokens.revokeAllForUser(user.id, tx);
      await this.audit.record(
        {
          actorId: user.id,
          action: 'account.password_reset',
          targetType: 'user',
          targetId: user.id,
        },
        tx,
      );
    });
    return { reset: true };
  }

  private async issueSession(user: User, deviceLabel?: string): Promise<Session> {
    const refresh = await this.tokens.issueRefreshToken(user.id, deviceLabel);
    return {
      accessToken: this.tokens.issueAccessToken(this.identity(user)),
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt.toISOString(),
      user: this.safe(user),
    };
  }
}
