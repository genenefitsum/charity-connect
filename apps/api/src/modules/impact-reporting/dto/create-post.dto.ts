import { IsInt, IsNumber, IsOptional, IsString, Length, Min } from 'class-validator';

/**
 * Body of POST /posts/impact (FR-147, FR-148): an impact report against a closed or fulfilled
 * need, stating how the donations were applied. Photographs are attached separately. The need's
 * state and ownership are checked in the service.
 */
export class CreateImpactUpdateDto {
  @IsString()
  @Length(36, 36)
  needId!: string;

  @IsString()
  @Length(10, 5000)
  body!: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  amountApplied?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  beneficiariesReached?: number;
}

/**
 * Body of POST /posts/progress (progress update). May be bound to a need or stand alone; it is
 * the organization's running account, shown in its feed.
 */
export class CreateProgressUpdateDto {
  @IsOptional()
  @IsString()
  @Length(36, 36)
  needId?: string;

  @IsString()
  @Length(10, 5000)
  body!: string;
}
