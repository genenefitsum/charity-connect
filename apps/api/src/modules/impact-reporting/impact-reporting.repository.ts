import { Injectable } from '@nestjs/common';
import { Post, PostState, PostType, Prisma, Visibility } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** The columned fields of a new post. */
export interface NewPost {
  organizationId: string;
  needId: string | null;
  postType: PostType;
  body: string;
  amountApplied: Prisma.Decimal | number | null;
  beneficiariesReached: number | null;
  visibility: Visibility;
}

/**
 * FM-15 data access over posts (shared with FM-16/FM-17, which extend it in P4). The donor list
 * for a need reads donations, a cross-boundary read the application layer asks for to satisfy
 * the impact-update notice (FR-150).
 */
@Injectable()
export class ImpactReportingRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: NewPost): Promise<Post> {
    return this.prisma.post.create({ data });
  }

  findById(id: string): Promise<Post | null> {
    return this.prisma.post.findUnique({ where: { id } });
  }

  setState(id: string, state: PostState): Promise<Post> {
    return this.prisma.post.update({ where: { id }, data: { state } });
  }

  listByNeed(needId: string): Promise<Post[]> {
    return this.prisma.post.findMany({ where: { needId }, orderBy: { publishedAt: 'desc' } });
  }

  listByOrganization(organizationId: string): Promise<Post[]> {
    return this.prisma.post.findMany({
      where: { organizationId },
      orderBy: { publishedAt: 'desc' },
    });
  }

  /** Whether an impact report already exists for a need (FR-151: record whether provided). */
  async needHasImpactReport(needId: string): Promise<boolean> {
    const count = await this.prisma.post.count({
      where: { needId, postType: PostType.IMPACT_REPORT },
    });
    return count > 0;
  }

  /** Distinct donors who gave to a need, for the impact-update notice (FR-150). */
  async listNeedDonorIds(needId: string): Promise<string[]> {
    const rows = await this.prisma.donation.findMany({
      where: { needId },
      select: { donorId: true },
      distinct: ['donorId'],
    });
    return rows.map((r) => r.donorId);
  }
}
