import { Injectable } from '@nestjs/common';
import { AuditLog, Category, DonationState, HourLogState, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** The platform indicators of the governance dashboard (FR-200). */
export interface DashboardIndicators {
  organizationsByState: Record<string, number>;
  needsByState: Record<string, number>;
  confirmedDonations: number;
  volunteerHoursConfirmed: string;
  certificatesIssued: number;
}

/**
 * FM-20 data access. Governance reads across the platform to present indicators and to serve the
 * read-only audit view (FR-202), and owns the categories reference data (FR-199).
 */
@Injectable()
export class GovernanceRepository {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(): Promise<DashboardIndicators> {
    const [orgs, needs, confirmedDonations, hours, certificatesIssued] = await Promise.all([
      this.prisma.organization.groupBy({ by: ['verificationState'], _count: true }),
      this.prisma.need.groupBy({ by: ['state'], _count: true }),
      this.prisma.donation.count({ where: { state: DonationState.CONFIRMED } }),
      this.prisma.volunteerHourLog.aggregate({
        where: { state: HourLogState.CONFIRMED },
        _sum: { hours: true },
      }),
      this.prisma.certificate.count(),
    ]);

    const toMap = <T extends string>(
      rows: { _count: number }[],
      key: (r: never) => T,
    ): Record<string, number> => Object.fromEntries(rows.map((r) => [key(r as never), r._count]));

    return {
      organizationsByState: toMap(orgs, (r: { verificationState: string }) => r.verificationState),
      needsByState: toMap(needs, (r: { state: string }) => r.state),
      confirmedDonations,
      volunteerHoursConfirmed: (hours._sum.hours ?? new Prisma.Decimal(0)).toString(),
      certificatesIssued,
    };
  }

  /** FR-202: the append-only audit log, newest first, read-only. */
  listAudit(limit: number, before?: bigint): Promise<AuditLog[]> {
    return this.prisma.auditLog.findMany({
      where: before ? { id: { lt: before } } : {},
      orderBy: { id: 'desc' },
      take: limit,
    });
  }

  listCategories(): Promise<Category[]> {
    return this.prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  createCategory(data: {
    nameEn: string;
    nameAm: string;
    iconKey: string;
    sortOrder: number;
  }): Promise<Category> {
    return this.prisma.category.create({ data });
  }

  updateCategory(id: number, data: Prisma.CategoryUpdateInput): Promise<Category> {
    return this.prisma.category.update({ where: { id }, data });
  }
}
