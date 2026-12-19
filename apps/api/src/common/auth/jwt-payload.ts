import { UserRole } from '@charity-connect/shared';

/**
 * The claims carried by a signed access token. `sub` is the account id; `role` drives the
 * role guard; `locale` lets a handler compose a message in the recipient's language without
 * another read. Nothing secret or mutable-critical is placed here.
 */
export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  locale: string;
}

/**
 * The identity attached to `request.user` once the JWT guard has verified the access token.
 * Resolved from the token alone; ownership is still re-read from the database per request (I-5).
 */
export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  locale: string;
}
