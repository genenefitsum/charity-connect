import { Injectable } from '@nestjs/common';
import { ModerationReport, ModerationTargetType, ReportReason, ReportState } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * FM-19 data access. Owns moderation_reports (Chapter 4 Table 4.2). A report's state moves from
 * OPEN to UPHELD or DISMISSED and is never deleted, so the queue and its disposal are one table.
 */
@Injectable()
export class ModerationRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: {
    reporterId: string;
    targetType: ModerationTargetType;
    targetId: string;
    reason: ReportReason;
    detail: string | null;
  }): Promise<ModerationReport> {
    return this.prisma.moderationReport.create({ data });
  }

  findById(id: string): Promise<ModerationReport | null> {
    return this.prisma.moderationReport.findUnique({ where: { id } });
  }

  listByState(state: ReportState): Promise<ModerationReport[]> {
    return this.prisma.moderationReport.findMany({
      where: { state },
      orderBy: { createdAt: 'asc' },
    });
  }

  resolve(id: string, state: ReportState, resolvedBy: string): Promise<ModerationReport> {
    return this.prisma.moderationReport.update({
      where: { id },
      data: { state, resolvedBy, resolvedAt: new Date() },
    });
  }
}
