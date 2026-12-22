import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { NeedState, NeedType } from '@prisma/client';

/** How a result set may be ordered (FR-040). */
export const DISCOVERY_SORTS = ['recent', 'closing', 'proximity'] as const;
export type DiscoverySort = (typeof DISCOVERY_SORTS)[number];

/**
 * Query of the discovery endpoints (FR-037 to FR-040). Free-text `q` is matched with LIKE
 * against name, description and category in both languages; Amharic full-text is limited
 * (constraint C-08), so this is prefix/substring matching, not ranked full-text search.
 */
export class DiscoveryQueryDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  region?: string;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  city?: string;

  @IsOptional()
  @IsEnum(NeedType)
  needType?: NeedType;

  @IsOptional()
  @IsEnum(NeedState)
  status?: NeedState;

  @IsOptional()
  @IsIn(DISCOVERY_SORTS)
  sort?: DiscoverySort;

  /** City to measure proximity against when sort = proximity. */
  @IsOptional()
  @IsString()
  @Length(1, 80)
  near?: string;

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
