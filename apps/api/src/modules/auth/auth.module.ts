import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { MeController } from './me.controller';
import { AuthService } from './auth.service';
import { AuthRepository } from './auth.repository';
import { PasswordService } from './password.service';
import { OtpService } from './otp.service';
import { TokensService } from './tokens.service';
import { LockoutService } from './lockout.service';
import { ConsoleSmsSender, SMS_SENDER, SmsSender } from './sms/sms-sender';

/**
 * FM-01 Account Registration and Authentication (FR-001 to FR-013).
 * Specification: Chapter 3, Table 3.1.
 *
 * The security primitives (JWT guard, roles guard, ownership guard, JwtService) come from the
 * global SecurityModule; this module adds the account flow. The SMS driver is chosen from
 * SMS_PROVIDER — `console` in development; a real gateway is a later driver (ADR 0002).
 */
@Module({
  controllers: [AuthController, MeController],
  providers: [
    AuthService,
    AuthRepository,
    PasswordService,
    OtpService,
    TokensService,
    LockoutService,
    {
      provide: SMS_SENDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): SmsSender => {
        const provider = config.get<string>('SMS_PROVIDER', 'console');
        switch (provider) {
          case 'console':
          default:
            return new ConsoleSmsSender();
        }
      },
    },
  ],
})
export class AuthModule {}
