import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NeedState,
  NotificationChannel,
  NotificationKind,
  Post,
  PostState,
  PostType,
  Visibility,
} from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OrganizationVerificationService } from '../organizations/organization-verification.service';
import { NeedsService } from '../needs/needs.service';
import { ImpactReportingRepository } from './impact-reporting.repository';
import { CreateImpactUpdateDto, CreateProgressUpdateDto } from './dto/create-post.dto';

/**
 * FM-15 application layer (FR-147 to FR-151). An impact update may be published only against a
 * need the caller's own verified organization owns, and only once that need is closed or
 * fulfilled; it links to the need (FR-149), notifies every donor to that need (FR-150), and is
 * the derived "Reported" state of the need lifecycle (Figure 4.4) without a dedicated enum value.
 */
@Injectable()
export class ImpactReportingService {
  constructor(
    private readonly repo: ImpactReportingRepository,
    private readonly organizations: OrganizationVerificationService,
    private readonly needs: NeedsService,
    private readonly audit: AuditLogService,
    private readonly notifications: NotificationsService,
  ) {}

  /** FR-147, FR-148, FR-150: publish an impact report against a closed or fulfilled need. */
  async publishImpactUpdate(
    userId: string,
    dto: CreateImpactUpdateDto,
    ip?: string,
  ): Promise<Post> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    const need = await this.needs.getOne(dto.needId);
    if (need.organizationId !== org.id) {
      throw new ForbiddenException('This need belongs to another organization.');
    }
    if (need.state !== NeedState.CLOSED && need.state !== NeedState.FULFILLED) {
      throw new ConflictException(
        'An impact update may be published only against a closed or fulfilled need.',
      );
    }

    const post = await this.repo.create({
      organizationId: org.id,
      needId: need.id,
      postType: PostType.IMPACT_REPORT,
      body: dto.body,
      amountApplied: dto.amountApplied ?? null,
      beneficiariesReached: dto.beneficiariesReached ?? null,
      visibility: Visibility.PUBLIC,
    });

    await this.audit.record({
      actorId: userId,
      action: 'post.impact_published',
      targetType: 'need',
      targetId: need.id,
      afterValue: { postId: post.id },
      ipAddress: ip ?? null,
    });

    for (const donorId of await this.repo.listNeedDonorIds(need.id)) {
      await this.notifications.notify({
        recipientId: donorId,
        kind: NotificationKind.IMPACT_PUBLISHED,
        payload: { needId: need.id, postId: post.id, title: need.title },
        channels: [NotificationChannel.IN_APP],
      });
    }
    return post;
  }

  /** A progress update, optionally bound to one of the organization's own needs. */
  async publishProgressUpdate(
    userId: string,
    dto: CreateProgressUpdateDto,
    ip?: string,
  ): Promise<Post> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    if (dto.needId) {
      const need = await this.needs.getOne(dto.needId);
      if (need.organizationId !== org.id) {
        throw new ForbiddenException('This need belongs to another organization.');
      }
    }
    const post = await this.repo.create({
      organizationId: org.id,
      needId: dto.needId ?? null,
      postType: PostType.PROGRESS_UPDATE,
      body: dto.body,
      amountApplied: null,
      beneficiariesReached: null,
      visibility: Visibility.PUBLIC,
    });
    await this.audit.record({
      actorId: userId,
      action: 'post.progress_published',
      targetType: 'post',
      targetId: post.id,
      ipAddress: ip ?? null,
    });
    return post;
  }

  /** FR-193: hide a post as a moderation outcome; the reason is carried by the moderation audit. */
  async hidePost(postId: string): Promise<Post> {
    const post = await this.repo.findById(postId);
    if (!post) throw new NotFoundException('Post not found.');
    return this.repo.setState(postId, PostState.HIDDEN);
  }

  /** FR-149: the updates reported against a need. */
  listForNeed(needId: string): Promise<Post[]> {
    return this.repo.listByNeed(needId);
  }

  /** FR-149: the feed of an organization. */
  listForOrganization(organizationId: string): Promise<Post[]> {
    return this.repo.listByOrganization(organizationId);
  }
}
