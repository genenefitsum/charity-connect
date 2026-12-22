import { IsIn, IsString, Length } from 'class-validator';
import { FollowSubjectType } from '@charity-connect/shared';

/** The subject kinds a donor may follow (revised Chapter 3, FR-041 and FR-042). */
export const FOLLOWABLE_SUBJECTS = [
  FollowSubjectType.ORGANIZATION,
  FollowSubjectType.CATEGORY,
] as const;
export type FollowableSubject = (typeof FOLLOWABLE_SUBJECTS)[number];

/**
 * Declare a follow (FR-041 organization, FR-042 cause category). The subject is named by its
 * kind and its id; the service re-reads the subject to prove it exists before recording the
 * follow, and records it on the natural key `(follower, subjectType, subjectId)` so a repeated
 * follow is idempotent rather than a duplicate (the table's unique key, Table 4.31).
 *
 * The revised chapter names only the organization and the cause category as followable, and no
 * alert level: the `follows.alert_level` column and the `DONOR` subject kind remain in the
 * schema from the earlier design but are not exposed here (ADR 0006).
 */
export class FollowDto {
  @IsIn(FOLLOWABLE_SUBJECTS)
  subjectType!: FollowableSubject;

  /** The id of the followed subject: an organization id (CHAR(36)) or a category id. */
  @IsString()
  @Length(1, 36)
  subjectId!: string;
}
