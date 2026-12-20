import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Need,
  NeedItem,
  NeedState,
  NeedType,
  NotificationChannel,
  NotificationKind,
} from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrganizationVerificationService } from '../organizations/organization-verification.service';
import { NeedsRepository } from './needs.repository';
import { CreateNeedDto } from './dto/create-need.dto';
import { UpdateNeedDto } from './dto/update-need.dto';

/**
 * FM-06 application layer (FR-056 to FR-065) and the need lifecycle of Figure 4.4 (Open →
 * Fulfilled/Expired/Closed → Archived). Publishing passes through the verification gate (I-1);
 * amendments keep the superseded version in the audit log (FR-059); a need with a confirmed
 * donation cannot be deleted, only archived (FR-064). The confirmed-progress transitions
 * (Fulfilled, FR-062/FR-063) are driven by the confirmation service in P5.
 */
@Injectable()
export class NeedsService {
  constructor(
    private readonly repo: NeedsRepository,
    private readonly organizations: OrganizationVerificationService,
    private readonly audit: AuditLogService,
    private readonly notifications: NotificationsService,
  ) {}

  /** FR-056 to FR-058: publish a need for the caller's own verified organization. */
  async publish(
    userId: string,
    dto: CreateNeedDto,
    ip?: string,
  ): Promise<Need & { items: NeedItem[] }> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    this.validateShape(dto);

    const need = await this.repo.create(
      {
        organizationId: org.id,
        categoryId: dto.categoryId,
        title: dto.title,
        description: dto.description,
        needType: dto.needType,
        targetAmount: dto.targetAmount ?? null,
        deadline: dto.deadline ? new Date(dto.deadline) : null,
      },
      (dto.items ?? []).map((i) => ({
        itemName: i.itemName,
        unit: i.unit,
        quantityRequested: i.quantityRequested,
      })),
    );

    await this.audit.record({
      actorId: userId,
      action: 'need.published',
      targetType: 'need',
      targetId: need.id,
      afterValue: { title: need.title, needType: need.needType, state: need.state },
      ipAddress: ip ?? null,
    });
    await this.notifyFollowers(need);

    const withItems = await this.repo.findWithItems(need.id);
    return withItems!;
  }

  private validateShape(dto: CreateNeedDto): void {
    const wantsMoney = dto.needType === NeedType.MONEY || dto.needType === NeedType.BOTH;
    const wantsGoods = dto.needType === NeedType.GOODS || dto.needType === NeedType.BOTH;
    if (wantsMoney && (dto.targetAmount === undefined || dto.targetAmount <= 0)) {
      throw new BadRequestException('A monetary need requires a positive target amount.');
    }
    if (wantsGoods && (!dto.items || dto.items.length === 0)) {
      throw new BadRequestException('An in-kind need requires at least one item.');
    }
  }

  private async requireOpen(needId: string): Promise<Need> {
    const need = await this.repo.findById(needId);
    if (!need) throw new NotFoundException('Need not found.');
    if (need.state !== NeedState.OPEN) {
      throw new ConflictException(`This action is only available while the need is open.`);
    }
    return need;
  }

  /** FR-059: amend an open need, writing the superseded version to the audit log. */
  async amend(userId: string, needId: string, dto: UpdateNeedDto, ip?: string): Promise<Need> {
    const need = await this.requireOpen(needId);
    const updated = await this.repo.update(needId, {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.targetAmount !== undefined ? { targetAmount: dto.targetAmount } : {}),
      ...(dto.deadline !== undefined ? { deadline: new Date(dto.deadline) } : {}),
    });
    await this.audit.record({
      actorId: userId,
      action: 'need.amended',
      targetType: 'need',
      targetId: needId,
      beforeValue: {
        title: need.title,
        description: need.description,
        targetAmount: need.targetAmount?.toString() ?? null,
        deadline: need.deadline?.toISOString() ?? null,
      },
      afterValue: {
        title: updated.title,
        description: updated.description,
        targetAmount: updated.targetAmount?.toString() ?? null,
        deadline: updated.deadline?.toISOString() ?? null,
      },
      ipAddress: ip ?? null,
    });
    return updated;
  }

  /** FR-060: close an open need early with a reason. */
  async close(userId: string, needId: string, reason: string, ip?: string): Promise<Need> {
    const need = await this.requireOpen(needId);
    const updated = await this.repo.setState(needId, NeedState.CLOSED, { closedReason: reason });
    await this.transition(userId, need, updated, 'need.closed', ip, reason);
    return updated;
  }

  /** FR-064: archive a need (the only disposal available once a donation is confirmed). */
  async archive(userId: string, needId: string, ip?: string): Promise<Need> {
    const need = await this.repo.findById(needId);
    if (!need) throw new NotFoundException('Need not found.');
    if (need.state === NeedState.ARCHIVED) return need;
    const updated = await this.repo.setState(needId, NeedState.ARCHIVED);
    await this.transition(userId, need, updated, 'need.archived', ip);
    return updated;
  }

  /** FR-064: delete a need only if no donation against it has been confirmed. */
  async remove(userId: string, needId: string, ip?: string): Promise<{ deleted: true }> {
    const need = await this.repo.findById(needId);
    if (!need) throw new NotFoundException('Need not found.');
    const confirmed = await this.repo.countConfirmedDonations(needId);
    if (confirmed > 0) {
      throw new ConflictException(
        'A need with a confirmed donation cannot be deleted; archive it instead.',
      );
    }
    await this.repo.delete(needId);
    await this.audit.record({
      actorId: userId,
      action: 'need.deleted',
      targetType: 'need',
      targetId: needId,
      beforeValue: { title: need.title, state: need.state },
      ipAddress: ip ?? null,
    });
    return { deleted: true };
  }

  /** FR-061: mark every overdue open need expired. Invoked by the scheduled job. */
  async expireOverdue(now = new Date()): Promise<number> {
    const overdue = await this.repo.listOverdue(now);
    for (const need of overdue) {
      const updated = await this.repo.setState(need.id, NeedState.EXPIRED);
      await this.transition(null, need, updated, 'need.expired');
    }
    return overdue.length;
  }

  /** The caller's own organization's needs. */
  async listMine(userId: string): Promise<Need[]> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    return this.repo.listByOrganization(org.id);
  }

  /** A single need with its items. */
  async getOne(needId: string): Promise<Need & { items: NeedItem[] }> {
    const need = await this.repo.findWithItems(needId);
    if (!need) throw new NotFoundException('Need not found.');
    return need;
  }

  private async transition(
    actorId: string | null,
    before: Need,
    after: Need,
    action: string,
    ip?: string,
    reason?: string,
  ): Promise<void> {
    await this.audit.record({
      actorId,
      action,
      targetType: 'need',
      targetId: before.id,
      beforeValue: { state: before.state },
      afterValue: { state: after.state, ...(reason ? { reason } : {}) },
      ipAddress: ip ?? null,
    });
  }

  private async notifyFollowers(need: Need): Promise<void> {
    const followers = await this.repo.listFollowerUserIds(need.organizationId, need.categoryId);
    for (const recipientId of followers) {
      await this.notifications.notify({
        recipientId,
        kind: NotificationKind.NEED_PUBLISHED,
        payload: { needId: need.id, title: need.title },
        channels: [NotificationChannel.IN_APP],
      });
    }
  }
}
