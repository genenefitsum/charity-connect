import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { NeedType } from '@prisma/client';

/** One in-kind item sought by a need (FR-057). */
export class NeedItemInput {
  @IsString()
  @Length(1, 120)
  itemName!: string;

  @IsString()
  @Length(1, 40)
  unit!: string;

  @IsInt()
  @IsPositive()
  quantityRequested!: number;
}

/**
 * Body of POST /needs (FR-056, FR-057, FR-058). The cross-field rules — money needs a target,
 * goods need items, both needs both — are enforced in the service, not here, so the message can
 * name the need type. An optional image (FR-056) has no column in Table 4.16 and is not accepted.
 */
export class CreateNeedDto {
  @IsString()
  @Length(3, 200)
  title!: string;

  @IsString()
  @Length(10, 5000)
  description!: string;

  @IsInt()
  categoryId!: number;

  @IsEnum(NeedType)
  needType!: NeedType;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  targetAmount?: number;

  @IsOptional()
  @IsDateString()
  deadline?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => NeedItemInput)
  items?: NeedItemInput[];
}
