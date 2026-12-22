import { IsEnum, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { ChannelType, SettlementMode } from '@prisma/client';

/** PUT /settlement/me (FR-031, FR-222): the organization's own follow-up window and provider ref. */
export class UpdateSettlementProfileDto {
  @IsInt()
  @Min(1)
  @Max(90)
  followUpWindowDays!: number;

  /** The sub-account reference held by the provider, used in direct mode only. */
  @IsOptional()
  @IsString()
  @Length(1, 120)
  providerAccountReference?: string;
}

/** POST /settlement/me/channels (FR-031): declare a channel a donor may use under recorded mode. */
export class AddChannelDto {
  @IsEnum(ChannelType)
  channelType!: ChannelType;

  @IsString()
  @Length(2, 160)
  accountName!: string;

  @IsString()
  @Length(2, 60)
  accountNumberMasked!: string;

  @IsOptional()
  @IsString()
  @Length(1, 255)
  instructions?: string;
}

/** POST /admin/organizations/:id/settlement-mode (FR-214): an administrator sets the mode. */
export class SetSettlementModeDto {
  @IsEnum(SettlementMode)
  mode!: SettlementMode;

  @IsString()
  @Length(5, 255)
  reason!: string;
}
