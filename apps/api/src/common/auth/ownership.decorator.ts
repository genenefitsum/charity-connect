import { SetMetadata } from '@nestjs/common';

/** How the owner of a target row is determined. */
export type OwnerKind = 'self' | 'donor' | 'organization';

/**
 * Describes the ownership check for one endpoint. `model` is the Prisma delegate to re-read
 * (for example 'need', 'donation', 'user'); `idParam` is the route parameter carrying the
 * target id; `owner` says whose identity the row must match; `field` overrides the owning
 * column when it is not the default for that kind.
 */
export interface OwnershipOptions {
  model: string;
  owner: OwnerKind;
  idParam?: string;
  field?: string;
}

/** Metadata key the OwnershipGuard reads. */
export const OWNERSHIP_KEY = 'ownership';

/**
 * Declares the second authorisation level (Chapter 4 §4.2.1.2, invariant I-5) for an endpoint:
 * the guard re-reads the named row and compares its owner with the token identity before the
 * handler runs. One decorator, twenty-two modules — so the check is written once and correctly.
 *
 * `@CheckOwnership({ model: 'donation', owner: 'organization' })`
 */
export const CheckOwnership = (options: OwnershipOptions): MethodDecorator =>
  SetMetadata(OWNERSHIP_KEY, options);
