import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Length,
} from 'class-validator';

/** Body of PATCH /me (FR-009, FR-013). Every field is optional; only those present are amended. */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(1, 120)
  displayName?: string;

  @IsOptional()
  @IsEmail()
  @Length(1, 120)
  email?: string;

  @IsOptional()
  @IsString()
  @Length(1, 80)
  city?: string;

  /** Causes of interest, by category id, used to order the discovery feed. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  preferredCategories?: number[];

  @IsOptional()
  @IsBoolean()
  anonymousByDefault?: boolean;
}
