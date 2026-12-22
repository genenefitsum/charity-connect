import { Injectable } from '@nestjs/common';
import { Follow, FollowSubjectType, VerificationState } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { FollowingQueryDto } from './dto/following-query.dto';

/**
 * FM-05 data access (revised Chapter 3, FR-041 to FR-043). This module owns the `follows` table
 * (Table 4.31) and reads and writes it through the global PrismaService. It also makes
 * existence-only reads of the subject a follow points at — a verified organization or a cause
 * category — purely to validate the follow before it is recorded; it never presents those rows.
 * The personalised feed itself is composed by DiscoveryService, which owns the needs read.
 */
@Injectable()
export class FollowingRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** The follow identified by its natural key, or null (the table's unique key, Table 4.31). */
  findFollow(
    followerId: string,
    subjectType: FollowSubjectType,
    subjectId: string,
  ): Promise<Follow | null> {
    return this.prisma.follow.findUnique({
      where: { followerId_subjectType_subjectId: { followerId, subjectType, subjectId } },
    });
  }

  /**
   * Record a follow (FR-041, FR-042). Upsert on the natural key makes a repeated follow
   * idempotent rather than a duplicate or an error; the alert level keeps its schema default,
   * as the revised chapter exposes no control over it.
   */
  upsertFollow(
    followerId: string,
    subjectType: FollowSubjectType,
    subjectId: string,
  ): Promise<Follow> {
    return this.prisma.follow.upsert({
      where: { followerId_subjectType_subjectId: { followerId, subjectType, subjectId } },
      create: { followerId, subjectType, subjectId },
      update: {},
    });
  }

  /** Remove a follow (FR-043). Returns the number of rows removed, so an absent follow is a no-op. */
  async deleteFollow(
    followerId: string,
    subjectType: FollowSubjectType,
    subjectId: string,
  ): Promise<number> {
    const result = await this.prisma.follow.deleteMany({
      where: { followerId, subjectType, subjectId },
    });
    return result.count;
  }

  /** What a follower follows, optionally of one kind, most recent first, paged (FR-041, FR-042). */
  listFollows(followerId: string, query: FollowingQueryDto): Promise<Follow[]> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    return this.prisma.follow.findMany({
      where: { followerId, ...(query.subjectType ? { subjectType: query.subjectType } : {}) },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  /** How many accounts follow a subject. A count only, never the follower list. */
  countFollowers(subjectType: FollowSubjectType, subjectId: string): Promise<number> {
    return this.prisma.follow.count({ where: { subjectType, subjectId } });
  }

  /** The subject ids a follower follows of one kind, for composing the personalised feed (FR-040). */
  async followedSubjectIds(followerId: string, subjectType: FollowSubjectType): Promise<string[]> {
    const rows = await this.prisma.follow.findMany({
      where: { followerId, subjectType },
      select: { subjectId: true },
    });
    return rows.map((row) => row.subjectId);
  }

  // --- Existence checks (validation only; these rows are never presented from here) ----------

  /** True if a VERIFIED organization with this id exists (I-1: only verified subjects matter). */
  async verifiedOrganizationExists(id: string): Promise<boolean> {
    const count = await this.prisma.organization.count({
      where: { id, verificationState: VerificationState.VERIFIED },
    });
    return count > 0;
  }

  /** True if a category with this id exists. follows.subject_id carries the id as a string. */
  async categoryExists(id: string): Promise<boolean> {
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) return false;
    const count = await this.prisma.category.count({ where: { id: numericId } });
    return count > 0;
  }
}
