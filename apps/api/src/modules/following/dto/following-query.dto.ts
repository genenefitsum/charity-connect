import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { FollowSubjectType } from '@charity-connect/shared';

/** Filter a follow list to one kind of subject, and page it (FR-049). */
export class FollowingQueryDto {
  @IsOptional()
  @IsEnum(FollowSubjectType)
  subjectType?: FollowSubjectType;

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
