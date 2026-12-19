import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { AccessTokenPayload, AuthenticatedUser } from './jwt-payload';
import { IS_PUBLIC_KEY } from './public.decorator';

/**
 * Verifies the access token on every request and attaches the identity to `request.user`,
 * running before any controller (Chapter 4 §4.2.1.1). A route marked `@Public` is admitted
 * without a token. Registered globally by SecurityModule, so protection is the default and
 * exposure is explicit.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('A bearer access token is required.');
    }

    try {
      const payload = this.jwt.verify<AccessTokenPayload>(header.slice('Bearer '.length));
      request.user = { id: payload.sub, role: payload.role, locale: payload.locale };
      return true;
    } catch {
      throw new UnauthorizedException('The access token is invalid or has expired.');
    }
  }
}
