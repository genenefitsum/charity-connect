import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@charity-connect/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from './jwt-payload';
import { OwnershipOptions, OWNERSHIP_KEY, OwnerKind } from './ownership.decorator';

/** The default owning column for each kind of ownership. */
const DEFAULT_FIELD: Record<OwnerKind, string> = {
  self: 'userId',
  donor: 'donorId',
  organization: 'organizationId',
};

/** A minimal view of a Prisma model delegate: enough to re-read one row by id. */
type Delegate = {
  findUnique: (args: { where: { id: string } }) => Promise<Record<string, unknown> | null>;
};

/**
 * The single, reusable ownership check (invariant I-5, Chapter 4 §4.2.1.2). For an endpoint
 * annotated with `@CheckOwnership`, it re-reads the target row from the database and compares
 * its owning donor or organization with the identity in the token. The comparison is always
 * against the stored row, never against an identifier supplied in the request, which is what
 * stops a caller substituting an id that is not theirs.
 *
 * An administrator passes: governance acts across organizations by design, and every such act
 * is already gated by `@Roles` and written to the audit log. A route with no `@CheckOwnership`
 * is not subject to this guard.
 */
@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.get<OwnershipOptions | undefined>(
      OWNERSHIP_KEY,
      context.getHandler(),
    );
    if (!options) return true;

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser; params: Record<string, string> }>();
    const user = request.user;
    if (!user) throw new UnauthorizedException('Authentication is required.');
    if (user.role === UserRole.ADMINISTRATOR) return true;

    const targetId = request.params[options.idParam ?? 'id'];
    if (!targetId) throw new NotFoundException('The target was not found.');

    const delegate = (this.prisma as unknown as Record<string, Delegate>)[options.model];
    const row = await delegate.findUnique({ where: { id: targetId } });
    if (!row) throw new NotFoundException('The target was not found.');

    const field = options.field ?? DEFAULT_FIELD[options.owner];
    const ownerId = row[field];

    if (options.owner === 'organization') {
      // The caller must be accepted staff of the organization that owns the row.
      const membership = await this.prisma.organizationStaff.findUnique({
        where: { userId: user.id },
      });
      if (!membership || membership.acceptedAt === null || membership.organizationId !== ownerId) {
        throw new ForbiddenException('This object belongs to another organization.');
      }
      return true;
    }

    // 'self' and 'donor': the owning column must equal the caller's own id.
    if (ownerId !== user.id) {
      throw new ForbiddenException('This object belongs to another account.');
    }
    return true;
  }
}
