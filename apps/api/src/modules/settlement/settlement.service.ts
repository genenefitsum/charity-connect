import { Injectable, NotFoundException } from '@nestjs/common';
import { SettlementChannel, SettlementMode, SettlementProfile } from '@prisma/client';
import { AuditLogService } from '../../audit/audit-log.service';
import { OrganizationVerificationService } from '../organizations/organization-verification.service';
import { SettlementRepository } from './settlement.repository';
import { AddChannelDto, UpdateSettlementProfileDto } from './dto/settlement.dto';

/**
 * FM-22 settlement configuration (FR-031, FR-214). The organization declares the channels a
 * donor may use and its follow-up window; an administrator sets the settlement mode, recording
 * the reason and time in the audit log. The donation routing of FR-215/FR-216 is driven by the
 * monetary-donation and confirmation services in P5; this module only configures.
 */
@Injectable()
export class SettlementService {
  constructor(
    private readonly repo: SettlementRepository,
    private readonly organizations: OrganizationVerificationService,
    private readonly audit: AuditLogService,
  ) {}

  async getMyProfile(
    userId: string,
  ): Promise<SettlementProfile & { channels: SettlementChannel[] }> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    const profile = await this.repo.findProfile(org.id);
    if (!profile) {
      const created = await this.repo.upsertWindow(org.id, 14, null);
      return { ...created, channels: [] };
    }
    return profile;
  }

  async updateMyProfile(
    userId: string,
    dto: UpdateSettlementProfileDto,
  ): Promise<SettlementProfile> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    return this.repo.upsertWindow(
      org.id,
      dto.followUpWindowDays,
      dto.providerAccountReference ?? null,
    );
  }

  async addChannel(userId: string, dto: AddChannelDto): Promise<SettlementChannel> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    const profile =
      (await this.repo.findProfile(org.id)) ?? (await this.repo.upsertWindow(org.id, 14, null));
    return this.repo.addChannel(profile.id, {
      channelType: dto.channelType,
      accountName: dto.accountName,
      accountNumberMasked: dto.accountNumberMasked,
      instructions: dto.instructions ?? null,
    });
  }

  async removeChannel(userId: string, channelId: string): Promise<{ removed: true }> {
    const org = await this.organizations.resolveStaffOrganization(userId);
    const profile = await this.repo.findProfile(org.id);
    const count = profile ? await this.repo.deactivateChannel(profile.id, channelId) : 0;
    if (count === 0) throw new NotFoundException('Channel not found.');
    return { removed: true };
  }

  /** FR-214: an administrator sets the settlement mode of a verified organization, with a reason. */
  async setMode(
    adminId: string,
    organizationId: string,
    mode: SettlementMode,
    reason: string,
    ip?: string,
  ): Promise<SettlementProfile> {
    await this.organizations.assertVerified(organizationId);
    const before = await this.repo.findProfile(organizationId);
    const updated = await this.repo.upsertMode(organizationId, mode);
    await this.audit.record({
      actorId: adminId,
      action: 'organization.settlement_mode_changed',
      targetType: 'organization',
      targetId: organizationId,
      beforeValue: { mode: before?.mode ?? null },
      afterValue: { mode: updated.mode, reason },
      ipAddress: ip ?? null,
    });
    return updated;
  }
}
