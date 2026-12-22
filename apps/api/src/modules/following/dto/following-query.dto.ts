import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { FOLLOWABLE_SUBJECTS, FollowableSubject } from './follow.dto';

/**
 * Filter a follow list to one kind of subject, and page it (FR-041, FR-042). Only the two
 * followable kinds are accepted, matching what a donor can follow in the first place.
 */
export class FollowingQueryDto {
  @IsOptional()
  @IsIn(FOLLOWABLE_SUBJECTS)
  subjectType?: FollowableSubject;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number;
}
