import { Injectable } from '@nestjs/common';
import { DonationState, Need, NeedItem, NeedState, NeedType, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** The columned fields of a new need (FR-056/FR-057). */
export interface NewNeed {
  organizationId: string;
  categoryId: number;
  title: string;
  description: string;
  needType: NeedType;
  targetAmount: Prisma.Decimal | number | null;
  deadline: Date | null;
}

/** One item of an in-kind need. */
export interface NewNeedItem {
  itemName: string;
  unit: string;
  quantityRequested: number;
}

/**
 * FM-06 data access. Owns needs and need_items (Chapter 4 Table 4.2). The confirmed-donation
 * count reads the donations table to enforce FR-064, which is a read across a boundary the
 * application layer asks for, not a write into another subsystem's tables.
 */
@Injectable()
export class NeedsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: NewNeed, items: NewNeedItem[]): Promise<Need> {
    return this.prisma.need.create({
      data: {
        ...data,
        ...(items.length > 0 ? { items: { create: items } } : {}),
      },
    });
  }

  findById(id: string): Promise<Need | null> {
    return this.prisma.need.findUnique({ where: { id } });
  }

  findWithItems(id: string): Promise<(Need & { items: NeedItem[] }) | null> {
    return this.prisma.need.findUnique({ where: { id }, include: { items: true } });
  }

  listByOrganization(organizationId: string): Promise<Need[]> {
    return this.prisma.need.findMany({
      where: { organizationId },
      orderBy: { publishedAt: 'desc' },
    });
  }

  update(id: string, data: Prisma.NeedUpdateInput): Promise<Need> {
    return this.prisma.need.update({ where: { id }, data });
  }

  setState(id: string, state: NeedState, extra: Prisma.NeedUpdateInput = {}): Promise<Need> {
    return this.prisma.need.update({ where: { id }, data: { state, ...extra } });
  }

  delete(id: string): Promise<Need> {
    return this.prisma.need.delete({ where: { id } });
  }

  /** Confirmed donations against a need (FR-064): zero permits deletion, otherwise archive. */
  countConfirmedDonations(needId: string): Promise<number> {
    return this.prisma.donation.count({
      where: { needId, state: DonationState.CONFIRMED },
    });
  }

  /** Open needs whose deadline has passed, for the expiry job (FR-061). */
  listOverdue(asOf: Date): Promise<Need[]> {
    return this.prisma.need.findMany({
      where: { state: NeedState.OPEN, deadline: { not: null, lt: asOf } },
    });
  }

  /**
   * The accounts to tell when a need is published (FR-065): followers of the organization and
   * followers of its cause category, at any alert level but NONE. Reads the follows table, which
   * FM-05 owns; this cross-read is temporary until the following module exposes a query, and is
   * a no-op until P4 populates follows.
   */
  async listFollowerUserIds(organizationId: string, categoryId: number): Promise<string[]> {
    const rows = await this.prisma.follow.findMany({
      where: {
        alertLevel: { not: 'NONE' },
        OR: [
          { subjectType: 'ORGANIZATION', subjectId: organizationId },
          { subjectType: 'CATEGORY', subjectId: String(categoryId) },
        ],
      },
      select: { followerId: true },
    });
    return [...new Set(rows.map((r) => r.followerId))];
  }
}
