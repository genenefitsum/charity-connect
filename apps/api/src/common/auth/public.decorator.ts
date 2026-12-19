import { SetMetadata } from '@nestjs/common';

/** Metadata key the JWT guard reads to decide whether a route skips authentication. */
export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route (or a whole controller) as reachable without a token, for the guest browsing
 * of FR-001 and for the sign-in endpoints themselves. Every other route is protected by
 * default, because the JWT guard runs globally.
 */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
