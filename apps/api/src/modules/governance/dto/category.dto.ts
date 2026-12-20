import { IsInt, IsOptional, IsString, Length, Min } from 'class-validator';

/** POST /admin/categories (FR-199): add a cause category to the reference data. */
export class CreateCategoryDto {
  @IsString()
  @Length(2, 80)
  nameEn!: string;

  @IsString()
  @Length(1, 80)
  nameAm!: string;

  @IsString()
  @Length(1, 40)
  iconKey!: string;

  @IsInt()
  @Min(0)
  sortOrder!: number;
}

/** PATCH /admin/categories/:id (FR-199): amend a cause category. */
export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  nameEn?: string;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  nameAm?: string;

  @IsOptional()
  @IsString()
  @Length(1, 40)
  iconKey?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
