import { Injectable, NotFoundException } from '@nestjs/common';
import { Follow, FollowSubjectType } from '@prisma/client';
import { FollowingRepository } from './following.repository';
import { FollowDto, FollowableSubject } from './dto/follow.dto';
import { FollowingQueryDto } from './dto/following-query.dto';

/** A follow returned to a client alongside how many others follow the same subject. */
export interface FollowWithCount {
  follow: Follow;
  followerCount: number;
}

/**
 * FM-05 application layer (revised Chapter 3, FR-041 to FR-043). A registered donor declares an
 * interest in an organization (FR-041) or a cause category (FR-042), reads back what they follow,
 * and ceases to follow at any time (FR-043). Every rule lives here; the repository only touches
 * the `follows` table and validates that the subject exists.
 *
 * Following is not a change to the standing of an organization, the state of a donation or the
 * role of an account, so it writes no audit row (invariant I-7 names only those three).
 */
@Injectable()
export class FollowingService {
  constructor(private readonly repo: FollowingRepository) {}

  /** FR-041, FR-042: follow a subject, after proving the subject exists. Idempotent. */
  async follow(followerId: string, dto: FollowDto): Promise<FollowWithCount> {
    await this.assertSubjectExists(dto.subjectType, dto.subjectId);
    const follow = await this.repo.upsertFollow(followerId, dto.subjectType, dto.subjectId);
    const followerCount = await this.repo.countFollowers(dto.subjectType, dto.subjectId);
    return { follow, followerCount };
  }

  /** FR-043: cease to follow a subject. A follow that is not held is a silent no-op. */
  async unfollow(
    followerId: string,
    subjectType: FollowableSubject,
    subjectId: string,
  ): Promise<{ removed: boolean }> {
    const count = await this.repo.deleteFollow(followerId, subjectType, subjectId);
    return { removed: count > 0 };
  }

  /** FR-041, FR-042: the list of subjects a donor follows, optionally of one kind. */
  list(followerId: string, query: FollowingQueryDto): Promise<Follow[]> {
    return this.repo.listFollows(followerId, query);
  }

  /** The followed subject ids of one kind, used by DiscoveryService to compose the feed (FR-040). */
  followedSubjectIds(followerId: string, subjectType: FollowSubjectType): Promise<string[]> {
    return this.repo.followedSubjectIds(followerId, subjectType);
  }

  private async assertSubjectExists(
    subjectType: FollowableSubject,
    subjectId: string,
  ): Promise<void> {
    const exists =
      subjectType === FollowSubjectType.ORGANIZATION
        ? await this.repo.verifiedOrganizationExists(subjectId)
        : await this.repo.categoryExists(subjectId);
    if (!exists) {
      const label = subjectType === FollowSubjectType.ORGANIZATION ? 'organization' : 'category';
      throw new NotFoundException(`No verified ${label} with that id to follow.`);
    }
  }
}
