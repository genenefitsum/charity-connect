import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@charity-connect/shared';
import { AuthenticatedUser } from './jwt-payload';
import { ROLES_KEY } from './roles.decorator';

/**
 * The first authorisation level (Chapter 4 §4.2.1.2): admits the request only where the role
 * claim is one the endpoint permits. Runs after JwtAuthGuard, so `request.user` is present.
 * A route with no `@Roles` is open to any authenticated account; ownership, where it matters,
 * is checked separately by OwnershipGuard.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user || !roles.includes(user.role)) {
      throw new ForbiddenException('This action is not permitted for your role.');
    }
    return true;
  }
}
