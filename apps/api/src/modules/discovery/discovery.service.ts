import { Injectable, NotFoundException } from '@nestjs/common';
import { FollowSubjectType, Prisma } from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { FollowingService } from '../following/following.service';
import {
  DiscoveryRepository,
  DiscoveredNeed,
  DiscoveredOpportunity,
  DiscoveredPost,
  FollowedSubjects,
} from './discovery.repository';
import { DiscoveryQueryDto } from './dto/discovery-query.dto';

/** A discovered need with its confirmed progress made explicit (FR-039). */
export interface NeedWithProgress {
  need: DiscoveredNeed;
  confirmedAmount: string;
  targetAmount: string | null;
  remainingAmount: string | null;
}

/** One entry in a donor's personalised feed (FR-040). Exactly one payload field is set. */
export interface FeedItem {
  type: 'NEED' | 'OPPORTUNITY' | 'IMPACT_REPORT';
  publishedAt: Date;
  need?: NeedWithProgress;
  opportunity?: DiscoveredOpportunity;
  impactReport?: DiscoveredPost;
}

/** How many of each kind to draw before merging, so one busy organization cannot crowd out all. */
const FEED_TAKE_PER_KIND = 50;

/**
 * FM-04 application layer (revised Chapter 3, FR-034 to FR-040). Presents verified organizations
 * and open needs to any visitor, with search, filters and ordering (FR-034 to FR-037), the full
 * profile of an organization (FR-038) and the confirmed progress of every need (FR-039). A search
 * that returns nothing is recorded anonymously in the audit log, so an administrator can see
 * where coverage is missing. For a signed-in donor it assembles a personalised feed from what
 * that donor follows (FR-040), reading the followed subject ids through the following service.
 */
@Injectable()
export class DiscoveryService {
  constructor(
    private readonly repo: DiscoveryRepository,
    private readonly audit: AuditLogService,
    private readonly following: FollowingService,
  ) {}

  /** FR-037 to FR-042: the open-needs feed, with progress and (best-effort) proximity order. */
  async needs(query: DiscoveryQueryDto): Promise<NeedWithProgress[]> {
    const rows = await this.repo.searchNeeds(query);

    const ordered =
      query.sort === 'proximity' && query.near
        ? [...rows].sort(
            (a, b) =>
              Number(b.organization.city === query.near) -
              Number(a.organization.city === query.near),
          )
        : rows;

    if (query.q && rows.length === 0) {
      await this.audit.record({
        actorId: null,
        action: 'search.no_result',
        targetType: 'search',
        targetId: 'needs',
        afterValue: { query: query.q, filters: this.filterSummary(query) },
      });
    }

    return ordered.map((need) => this.withProgress(need));
  }

  /** FR-037, FR-038, FR-039: the verified-organizations list. */
  organizations(query: DiscoveryQueryDto) {
    return this.repo.searchOrganizations(query);
  }

  /** FR-038: the full public profile of a verified organization. */
  async organizationProfile(id: string) {
    const org = await this.repo.findVerifiedProfile(id);
    if (!org) throw new NotFoundException('Organization not found.');
    return org;
  }

  /**
   * FR-040: the personalised feed of a signed-in donor — the new needs, new volunteer
   * opportunities and new impact reports of the organizations and causes that donor follows,
   * merged into one list ordered by recency. A donor who follows nothing gets an empty feed
   * rather than a general listing; discovery search remains the way to find something new.
   */
  async personalFeed(donorId: string, page = 1, pageSize = 20): Promise<FeedItem[]> {
    const subjects = await this.resolveFollowedSubjects(donorId);
    if (subjects.organizationIds.length === 0 && subjects.categoryIds.length === 0) {
      return [];
    }

    const [needs, opportunities, impactReports] = await Promise.all([
      this.repo.feedNeeds(subjects, FEED_TAKE_PER_KIND),
      this.repo.feedOpportunities(subjects, FEED_TAKE_PER_KIND),
      this.repo.feedImpactReports(subjects, FEED_TAKE_PER_KIND),
    ]);

    const items: FeedItem[] = [
      ...needs.map((need) => ({
        type: 'NEED' as const,
        publishedAt: need.publishedAt,
        need: this.withProgress(need),
      })),
      ...opportunities.map((opportunity) => ({
        type: 'OPPORTUNITY' as const,
        publishedAt: opportunity.startsOn,
        opportunity,
      })),
      ...impactReports.map((impactReport) => ({
        type: 'IMPACT_REPORT' as const,
        publishedAt: impactReport.publishedAt,
        impactReport,
      })),
    ];

    items.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
    return items.slice((page - 1) * pageSize, (page - 1) * pageSize + pageSize);
  }

  /** The followed organizations and causes of a donor, as the ids the feed reads need. */
  private async resolveFollowedSubjects(donorId: string): Promise<FollowedSubjects> {
    const [organizationIds, categoryIdStrings] = await Promise.all([
      this.following.followedSubjectIds(donorId, FollowSubjectType.ORGANIZATION),
      this.following.followedSubjectIds(donorId, FollowSubjectType.CATEGORY),
    ]);
    const categoryIds = categoryIdStrings
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id));
    return { organizationIds, categoryIds };
  }

  private withProgress(need: DiscoveredNeed): NeedWithProgress {
    const target = need.targetAmount;
    const confirmed = need.confirmedAmount;
    const remaining = target
      ? Prisma.Decimal.max(new Prisma.Decimal(0), target.minus(confirmed))
      : null;
    return {
      need,
      confirmedAmount: confirmed.toString(),
      targetAmount: target ? target.toString() : null,
      remainingAmount: remaining ? remaining.toString() : null,
    };
  }

  private filterSummary(query: DiscoveryQueryDto): Record<string, string | number | null> {
    return {
      categoryId: query.categoryId ?? null,
      region: query.region ?? null,
      city: query.city ?? null,
      needType: query.needType ?? null,
    };
  }
}
