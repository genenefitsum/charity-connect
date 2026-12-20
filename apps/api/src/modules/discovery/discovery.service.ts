import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { DiscoveryRepository, DiscoveredNeed } from './discovery.repository';
import { DiscoveryQueryDto } from './dto/discovery-query.dto';

/** A discovered need with its confirmed progress made explicit (FR-042). */
export interface NeedWithProgress {
  need: DiscoveredNeed;
  confirmedAmount: string;
  targetAmount: string | null;
  remainingAmount: string | null;
}

/**
 * FM-04 application layer (FR-037 to FR-043). Presents verified organizations and open needs to
 * any visitor, with search, filters and ordering, and states the confirmed progress of every
 * need. A search that returns nothing is recorded anonymously in the audit log (FR-043), so an
 * administrator can see where coverage is missing.
 */
@Injectable()
export class DiscoveryService {
  constructor(
    private readonly repo: DiscoveryRepository,
    private readonly audit: AuditLogService,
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

  /** FR-041: the full public profile of a verified organization. */
  async organizationProfile(id: string) {
    const org = await this.repo.findVerifiedProfile(id);
    if (!org) throw new NotFoundException('Organization not found.');
    return org;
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
