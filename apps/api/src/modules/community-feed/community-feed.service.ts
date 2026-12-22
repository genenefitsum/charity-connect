import { Injectable } from '@nestjs/common';
import { FollowSubjectType } from '@prisma/client';
import { FollowingService } from '../following/following.service';
import { CommunityFeedRepository, FeedPost } from './community-feed.repository';
import { CommunityFeedQueryDto } from './dto/community-feed-query.dto';

/**
 * FM-17 community-feed application layer (revised Chapter 3, FR-156). The community feed is the
 * posts of verified organizations — progress updates and impact reports — ordered by recency. A
 * guest reads the whole feed; a signed-in donor may instead read it narrowed to the organizations
 * and causes they follow, which is composed from their follows through the following service so
 * this module never reaches into the `follows` table it does not own (Chapter 4 §4.1).
 *
 * Donor-authored posts (FR-154, FR-155) are not built here: the `posts` table binds every post to
 * an organization and has no donor author, so they await a schema addition (recorded in the plan).
 */
@Injectable()
export class CommunityFeedService {
  constructor(
    private readonly repo: CommunityFeedRepository,
    private readonly following: FollowingService,
  ) {}

  /** FR-156: the whole community feed, most recent first. */
  feed(query: CommunityFeedQueryDto): Promise<FeedPost[]> {
    const { page, pageSize } = this.paging(query);
    return this.repo.feedAll(page, pageSize);
  }

  /** FR-156: the feed narrowed to the organizations and causes the given donor follows. */
  async followingFeed(donorId: string, query: CommunityFeedQueryDto): Promise<FeedPost[]> {
    const { page, pageSize } = this.paging(query);
    const [organizationIds, categoryIdStrings] = await Promise.all([
      this.following.followedSubjectIds(donorId, FollowSubjectType.ORGANIZATION),
      this.following.followedSubjectIds(donorId, FollowSubjectType.CATEGORY),
    ]);
    const categoryIds = categoryIdStrings
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id));
    return this.repo.feedFollowing({ organizationIds, categoryIds }, page, pageSize);
  }

  private paging(query: CommunityFeedQueryDto): { page: number; pageSize: number } {
    return { page: query.page ?? 1, pageSize: query.pageSize ?? 20 };
  }
}
