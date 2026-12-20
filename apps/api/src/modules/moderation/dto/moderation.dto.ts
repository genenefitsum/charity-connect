import { IsEnum, IsIn, IsOptional, IsString, Length } from 'class-validator';
import { ModerationTargetType, ReportReason } from '@prisma/client';

/** The outcome actions an administrator may take on upholding a report (FR-193). */
export const MODERATION_ACTIONS = [
  'NONE',
  'HIDE_POST',
  'WITHDRAW_NEED',
  'SUSPEND_ORGANIZATION',
] as const;
export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

/**
 * Body of POST /reports (FR-188, FR-189). A user reports an organization, need, post or comment
 * (the target types the schema enumerates; opportunities are not among them — see ADR 0005), or
 * submits a complaint as a report against an organization.
 */
export class CreateReportDto {
  @IsEnum(ModerationTargetType)
  targetType!: ModerationTargetType;

  @IsString()
  @Length(1, 36)
  targetId!: string;

  @IsEnum(ReportReason)
  reason!: ReportReason;

  @IsOptional()
  @IsString()
  @Length(1, 5000)
  detail?: string;
}

/** Body of POST /admin/reports/:id/resolve (FR-192, FR-193): record an outcome and optional act. */
export class ResolveReportDto {
  @IsIn(['UPHELD', 'DISMISSED'])
  outcome!: 'UPHELD' | 'DISMISSED';

  @IsString()
  @Length(5, 500)
  note!: string;

  @IsOptional()
  @IsIn(MODERATION_ACTIONS)
  action?: ModerationAction;
}
