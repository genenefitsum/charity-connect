import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { OwnershipGuard } from './ownership.guard';

/**
 * The security spine every module inherits. Configures the access-token signer and registers
 * the role pipeline globally: JwtAuthGuard first (so `request.user` exists), then RolesGuard.
 * OwnershipGuard is provided for per-endpoint use via `@CheckOwnership`. Global and exporting
 * JwtModule, so JwtService is injectable wherever a token is signed.
 *
 * Only the access secret lives here; refresh tokens are opaque random strings checked against
 * the database, not JWTs, so they can be revoked per device (ADR 0002).
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        // jsonwebtoken types expiresIn as number | templated string; our env value is a
        // runtime string such as '15m', which it accepts. Cast through unknown to satisfy it.
        signOptions: {
          expiresIn: config.getOrThrow<string>('JWT_ACCESS_TTL') as unknown as number,
        },
      }),
    }),
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    OwnershipGuard,
  ],
  exports: [JwtModule, OwnershipGuard],
})
export class SecurityModule {}
