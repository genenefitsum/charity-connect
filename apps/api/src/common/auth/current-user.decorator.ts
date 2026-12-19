import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedUser } from './jwt-payload';

/**
 * Injects the authenticated identity the JWT guard placed on the request. On a route the guard
 * has admitted it is always present; on a `@Public` route it may be undefined.
 *
 * Usage: `getProfile(@CurrentUser() user: AuthenticatedUser) { ... }`.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    return request.user;
  },
);
