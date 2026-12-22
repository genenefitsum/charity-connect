import { Injectable } from '@nestjs/common';
import {
  Category,
  Need,
  NeedItem,
  Organization,
  OpportunityState,
  Post,
  PostState,
  PostType,
  Prisma,
  VerificationState,
  VolunteerOpportunity,
} from '@prisma/client';
import { DiscoveryQueryDto } from './dto/discovery-query.dto';
import { PrismaService } from '../../prisma/prisma.service';

/** A need as presented in discovery, with its organization and category. */
export type DiscoveredNeed = Need & { organization: Organization; category: Category };

/** A volunteer opportunity as presented in discovery, with its organization and category. */
export type DiscoveredOpportunity = VolunteerOpportunity & {
  organization: Organization;
  category: Category;
};

/** An impact report as presented in the feed, with its organization. */
export type DiscoveredPost = Post & { organization: Organization };

/** The subjects a donor follows, as ids, used to compose the personalised feed (FR-040). */
export interface FollowedSubjects {
  organizationIds: string[];
  categoryIds: number[];
}

/**
 * FM-04 data access. Discovery is a read-only aggregator: it reads needs, organizations, posts
 * and categories for presentation to a visitor. It writes nothing except the anonymous
 * zero-result search record (FR-043), which the service routes to the append-only audit log.
 */
@Injectable()
export class DiscoveryRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Open needs of verified organizations, filtered, searched and ordered (FR-037 to FR-040). */
  searchNeeds(query: DiscoveryQueryDto): Promise<DiscoveredNeed[]> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const where: Prisma.NeedWhereInput = {
      state: query.status ?? 'OPEN',
      organization: { verificationState: VerificationState.VERIFIED },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.needType ? { needType: query.needType } : {}),
      ...(query.region || query.city
        ? {
            organization: {
              verificationState: VerificationState.VERIFIED,
              region: query.region,
              city: query.city,
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q } },
              { description: { contains: query.q } },
              {
                category: {
                  OR: [{ nameEn: { contains: query.q } }, { nameAm: { contains: query.q } }],
                },
              },
              { organization: { legalName: { contains: query.q } } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.NeedOrderByWithRelationInput =
      query.sort === 'closing' ? { deadline: 'asc' } : { publishedAt: 'desc' };

    return this.prisma.need.findMany({
      where,
      orderBy,
      include: { organization: true, category: true },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  /** Verified organizations, filtered and searched (FR-037, FR-038, FR-039). */
  searchOrganizations(query: DiscoveryQueryDto): Promise<Organization[]> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    return this.prisma.organization.findMany({
      where: {
        verificationState: VerificationState.VERIFIED,
        ...(query.region ? { region: query.region } : {}),
        ...(query.city ? { city: query.city } : {}),
        ...(query.q
          ? {
              OR: [
                { legalName: { contains: query.q } },
                { tradeName: { contains: query.q } },
                { about: { contains: query.q } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  /** FR-041: a verified organization with its open needs, impact updates and community posts. */
  findVerifiedProfile(
    id: string,
  ): Promise<(Organization & { needs: (Need & { items: NeedItem[] })[]; posts: Post[] }) | null> {
    return this.prisma.organization.findFirst({
      where: { id, verificationState: VerificationState.VERIFIED },
      include: {
        needs: {
          where: { state: 'OPEN' },
          include: { items: true },
          orderBy: { publishedAt: 'desc' },
        },
        posts: { where: { state: PostState.PUBLISHED }, orderBy: { publishedAt: 'desc' } },
      },
    });
  }

  // --- Personalised feed reads (FR-040) ------------------------------------------------------
  //
  // The feed is drawn from the organizations and causes a donor follows: an item qualifies if it
  // belongs to a followed organization or carries a followed cause category. Every item is of a
  // verified organization (I-1). These are read-only presentation queries, like the rest of the
  // aggregator; the followed-subject ids are supplied by the following service, not read here.

  /** New open needs of followed organizations or followed causes (FR-040). */
  feedNeeds(subjects: FollowedSubjects, take: number): Promise<DiscoveredNeed[]> {
    return this.prisma.need.findMany({
      where: {
        state: 'OPEN',
        organization: { verificationState: VerificationState.VERIFIED },
        OR: [
          { organizationId: { in: subjects.organizationIds } },
          { categoryId: { in: subjects.categoryIds } },
        ],
      },
      include: { organization: true, category: true },
      orderBy: { publishedAt: 'desc' },
      take,
    });
  }

  /** New open volunteer opportunities of followed organizations or followed causes (FR-040). */
  feedOpportunities(subjects: FollowedSubjects, take: number): Promise<DiscoveredOpportunity[]> {
    return this.prisma.volunteerOpportunity.findMany({
      where: {
        state: OpportunityState.OPEN,
        organization: { verificationState: VerificationState.VERIFIED },
        OR: [
          { organizationId: { in: subjects.organizationIds } },
          { categoryId: { in: subjects.categoryIds } },
        ],
      },
      include: { organization: true, category: true },
      orderBy: { startsOn: 'desc' },
      take,
    });
  }

  /** New impact reports published by followed organizations (FR-040). Posts carry no category. */
  feedImpactReports(subjects: FollowedSubjects, take: number): Promise<DiscoveredPost[]> {
    return this.prisma.post.findMany({
      where: {
        state: PostState.PUBLISHED,
        postType: PostType.IMPACT_REPORT,
        organizationId: { in: subjects.organizationIds },
        organization: { verificationState: VerificationState.VERIFIED },
      },
      include: { organization: true },
      orderBy: { publishedAt: 'desc' },
      take,
    });
  }
}
