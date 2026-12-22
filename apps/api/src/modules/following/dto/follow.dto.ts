import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { AlertLevel, FollowSubjectType } from '@charity-connect/shared';

/**
 * Create or update a follow (FR-044 to FR-047). A donor follows an organization, a category or
 * another donor, and chooses how loudly to be told about it (`alertLevel`). The subject is named
 * by its kind and id; the service re-reads the subject to prove it exists before recording the
 * follow, and re-reads the follow by its natural key `(follower, subjectType, subjectId)` so a
 * repeated follow is idempotent rather than a duplicate (the table's unique key, Table 4.31).
 */
export class FollowDto {
  @IsEnum(FollowSubjectType)
  subjectType!: FollowSubjectType;

  /** The id of the followed subject: an organization id, a donor user id, or a category id. */
  @IsString()
  @Length(1, 36)
  subjectId!: string;

  @IsOptional()
  @IsEnum(AlertLevel)
  alertLevel?: AlertLevel;
}

/** Change only the alert level of an existing follow (FR-047). */
export class UpdateAlertLevelDto {
  @IsEnum(AlertLevel)
  alertLevel!: AlertLevel;
}
