import { Injectable } from '@nestjs/common';
import { ChannelType, SettlementChannel, SettlementMode, SettlementProfile } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * FM-22 data access. Owns settlement_profiles and settlement_channels (Chapter 4 Table 4.2).
 * Exactly one profile exists per organization; channels are cleared rather than deleted when a
 * channel is withdrawn, so past records remain readable.
 */
@Injectable()
export class SettlementRepository {
  constructor(private readonly prisma: PrismaService) {}

  findProfile(
    organizationId: string,
  ): Promise<(SettlementProfile & { channels: SettlementChannel[] }) | null> {
    return this.prisma.settlementProfile.findUnique({
      where: { organizationId },
      include: { channels: { where: { isActive: true } } },
    });
  }

  /** Create the profile if absent or update its mode (FR-214); one row per organization. */
  upsertMode(organizationId: string, mode: SettlementMode): Promise<SettlementProfile> {
    return this.prisma.settlementProfile.upsert({
      where: { organizationId },
      update: { mode },
      create: { organizationId, mode, followUpWindowDays: 14 },
    });
  }

  upsertWindow(
    organizationId: string,
    followUpWindowDays: number,
    providerAccountReference: string | null,
  ): Promise<SettlementProfile> {
    return this.prisma.settlementProfile.upsert({
      where: { organizationId },
      update: { followUpWindowDays, providerAccountReference },
      create: {
        organizationId,
        mode: SettlementMode.NON_MONETARY,
        followUpWindowDays,
        providerAccountReference,
      },
    });
  }

  addChannel(
    settlementProfileId: string,
    data: {
      channelType: ChannelType;
      accountName: string;
      accountNumberMasked: string;
      instructions: string | null;
    },
  ): Promise<SettlementChannel> {
    return this.prisma.settlementChannel.create({ data: { settlementProfileId, ...data } });
  }

  /** Withdraw a channel by clearing it (FR: cleared, not deleted), scoped to its own profile. */
  deactivateChannel(settlementProfileId: string, channelId: string): Promise<number> {
    return this.prisma.settlementChannel
      .updateMany({ where: { id: channelId, settlementProfileId }, data: { isActive: false } })
      .then((r) => r.count);
  }
}
