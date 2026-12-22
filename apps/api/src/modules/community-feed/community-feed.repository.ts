import { Injectable } from '@nestjs/common';
import {
  Need,
  Organization,
  Post,
  PostMedia,
  PostState,
  Prisma,
  VerificationState,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** A feed post with its organization, attachments and (for an impact report) the need it reports on. */
export type FeedPost = Post & {
  organization: Organization;
  media: PostMedia[];
  need: Need | null;
};

/** The followed subjects that narrow the feed (FR-156). */
export interface FeedFollowFilter {
  organizationIds: string[];
  categoryIds: number[];
}

/**
 * FM-17 community-feed data access (revised Chapter 3, FR-156). A read-only view over the posts
 * verified organizations publish — progress updates and impact reports. Every post shown belongs
 * to a verified organization (I-1); a post of a suspended or unverified organization never
 * appears. The feed may be read whole, ordered by recency, or narrowed to what a donor follows.
 */
@Injectable()
export class CommunityFeedRepository {
  private static readonly include = {
    organization: true,
    media: true,
    need: true,
  } as const;

  constructor(private readonly prisma: PrismaService) {}

  /** The whole community feed, most recent first (FR-156). */
  feedAll(page: number, pageSize: number): Promise<FeedPost[]> {
    return this.prisma.post.findMany({
      where: {
        state: PostState.PUBLISHED,
        organization: { verificationState: VerificationState.VERIFIED },
      },
      include: CommunityFeedRepository.include,
      orderBy: { publishedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  /**
   * The feed narrowed to the organizations and the causes a donor follows (FR-156): a post of a
   * followed organization, or an impact report bound to a need in a followed cause.
   */
  feedFollowing(filter: FeedFollowFilter, page: number, pageSize: number): Promise<FeedPost[]> {
    const clauses: Prisma.PostWhereInput[] = [];
    if (filter.organizationIds.length > 0) {
      clauses.push({ organizationId: { in: filter.organizationIds } });
    }
    if (filter.categoryIds.length > 0) {
      clauses.push({ need: { categoryId: { in: filter.categoryIds } } });
    }
    if (clauses.length === 0) return Promise.resolve([]);

    return this.prisma.post.findMany({
      where: {
        state: PostState.PUBLISHED,
        organization: { verificationState: VerificationState.VERIFIED },
        OR: clauses,
      },
      include: CommunityFeedRepository.include,
      orderBy: { publishedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }
}
