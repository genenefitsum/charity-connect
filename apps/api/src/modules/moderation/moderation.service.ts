import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ModerationReport,
  NotificationChannel,
  NotificationKind,
  ReportState,
} from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrganizationVerificationService } from '../organizations/organization-verification.service';
import { NeedsService } from '../needs/needs.service';
import { ImpactReportingService } from '../impact-reporting/impact-reporting.service';
import { ModerationRepository } from './moderation.repository';
import { CreateReportDto, ModerationAction, ResolveReportDto } from './dto/moderation.dto';

/**
 * FM-19 application layer (FR-188 to FR-195). A user reports a target; the report enters the
 * queue with its id as the tracking reference; an administrator records an outcome and may, on
 * upholding it, hide a post, withdraw a need or suspend an organization (FR-193). Every act is
 * audited (FR-194) and the reporter is informed of the outcome (FR-195).
 */
@Injectable()
export class ModerationService {
  constructor(
    private readonly repo: ModerationRepository,
    private readonly organizations: OrganizationVerificationService,
    private readonly needs: NeedsService,
    private readonly impact: ImpactReportingService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditLogService,
  ) {}

  /** FR-188, FR-189, FR-190: raise a report; its id is the tracking reference. */
  async report(
    reporterId: string,
    dto: CreateReportDto,
    ip?: string,
  ): Promise<{ reference: string }> {
    const report = await this.repo.create({
      reporterId,
      targetType: dto.targetType,
      targetId: dto.targetId,
      reason: dto.reason,
      detail: dto.detail ?? null,
    });
    await this.audit.record({
      actorId: reporterId,
      action: 'moderation.reported',
      targetType: dto.targetType.toLowerCase(),
      targetId: dto.targetId,
      afterValue: { reportId: report.id, reason: dto.reason },
      ipAddress: ip ?? null,
    });
    return { reference: report.id };
  }

  /** FR-191: the moderation queue — open reports, oldest first. */
  listQueue(): Promise<ModerationReport[]> {
    return this.repo.listByState(ReportState.OPEN);
  }

  /** FR-192: one report for examination. */
  async getOne(id: string): Promise<ModerationReport> {
    const report = await this.repo.findById(id);
    if (!report) throw new NotFoundException('Report not found.');
    return report;
  }

  /** FR-192 to FR-195: record an outcome, take the chosen act, audit it and inform the reporter. */
  async resolve(
    adminId: string,
    reportId: string,
    dto: ResolveReportDto,
    ip?: string,
  ): Promise<ModerationReport> {
    const report = await this.getOne(reportId);
    if (report.state !== ReportState.OPEN) {
      throw new ConflictException('This report has already been resolved.');
    }

    if (dto.outcome === 'UPHELD') {
      await this.applyAction(adminId, report, dto.action ?? 'NONE', dto.note, ip);
    }

    const state = dto.outcome === 'UPHELD' ? ReportState.UPHELD : ReportState.DISMISSED;
    const resolved = await this.repo.resolve(reportId, state, adminId);

    await this.audit.record({
      actorId: adminId,
      action: 'moderation.resolved',
      targetType: 'moderation_report',
      targetId: reportId,
      beforeValue: { state: report.state },
      afterValue: { state, action: dto.action ?? 'NONE', note: dto.note },
      ipAddress: ip ?? null,
    });

    await this.notifications.notify({
      recipientId: report.reporterId,
      kind: NotificationKind.ORGANIZATION_DECISION,
      payload: { reportId, outcome: dto.outcome, note: dto.note },
      channels: [NotificationChannel.IN_APP],
    });
    return resolved;
  }

  private async applyAction(
    adminId: string,
    report: ModerationReport,
    action: ModerationAction,
    note: string,
    ip?: string,
  ): Promise<void> {
    switch (action) {
      case 'HIDE_POST':
        await this.impact.hidePost(report.targetId);
        return;
      case 'WITHDRAW_NEED':
        await this.needs.archive(adminId, report.targetId, ip);
        return;
      case 'SUSPEND_ORGANIZATION':
        await this.organizations.suspend(report.targetId, adminId, note, ip);
        return;
      case 'NONE':
      default:
        return;
    }
  }
}
