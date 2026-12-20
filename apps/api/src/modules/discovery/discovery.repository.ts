import { Injectable } from '@nestjs/common';
import {
  Category,
  Need,
  NeedItem,
  Organization,
  Post,
  PostState,
  Prisma,
  VerificationState,
} from '@prisma/client';
import { DiscoveryQueryDto } from './dto/discovery-query.dto';
import { PrismaService } from '../../prisma/prisma.service';

/** A need as presented in discovery, with its organization and category. */
export type DiscoveredNeed = Need & { organization: Organization; category: Category };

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
}
