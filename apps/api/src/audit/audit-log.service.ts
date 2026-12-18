import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/** A client that can run a write: either the PrismaService or an interactive transaction. */
type PrismaWriter = PrismaService | Prisma.TransactionClient;

/** One append-only audit entry (Table 4.39). before/after hold only the fields that changed. */
export interface AuditEntry {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  beforeValue?: Prisma.InputJsonValue | null;
  afterValue?: Prisma.InputJsonValue | null;
  ipAddress?: string | null;
}

/**
 * The single writer of the append-only audit log (invariant I-7). Every change to the
 * standing of an organization, the state of a donation or the role of an account records a
 * row here with actor, before, after, address and time; no code path updates or deletes one.
 *
 * `record` accepts an optional transaction client so the entry is written in the same
 * transaction as the change it records (invariant I-3): pass `tx` from inside
 * `prisma.$transaction(...)`, or omit it to write standalone.
 */
@Injectable()
export class AuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry, tx?: Prisma.TransactionClient): Promise<void> {
    const client: PrismaWriter = tx ?? this.prisma;
    await client.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        beforeValue: entry.beforeValue ?? Prisma.JsonNull,
        afterValue: entry.afterValue ?? Prisma.JsonNull,
        ipAddress: entry.ipAddress ?? null,
      },
    });
  }
}
