import { IsDateString, IsNumber, IsOptional, IsString, Length, Min } from 'class-validator';

/**
 * Body of PATCH /needs/:id (FR-059). Amends an open need; only the present fields change. The
 * superseded version is written to the audit log by the service, so the change is recoverable.
 * The category and type are fixed once published and are not amendable here.
 */
export class UpdateNeedDto {
  @IsOptional()
  @IsString()
  @Length(3, 200)
  title?: string;

  @IsOptional()
  @IsString()
  @Length(10, 5000)
  description?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  targetAmount?: number;

  @IsOptional()
  @IsDateString()
  deadline?: string;
}
