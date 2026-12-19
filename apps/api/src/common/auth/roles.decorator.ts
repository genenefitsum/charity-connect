import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';

/** Metadata key the roles guard reads for the roles a route permits. */
export const ROLES_KEY = 'roles';

/**
 * Restricts a route to one or more roles (the first authorisation level of Chapter 4 §4.2.1.2).
 * `@Roles(UserRole.ADMINISTRATOR)` keeps a donor out of the administration panel. A route with
 * no `@Roles` is open to any authenticated account.
 */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
