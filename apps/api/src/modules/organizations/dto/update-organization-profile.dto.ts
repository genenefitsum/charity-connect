import { IsOptional, IsString, Length } from 'class-validator';

/**
 * Body of PATCH /organizations/me (FM-03, FR-030). Amends the columned profile fields only; the
 * fields without a column (mission, year, website, social, cover, gallery) are deferred per
 * ADR 0004. The logo is set separately through an upload.
 */
export class UpdateOrganizationProfileDto {
  @IsOptional()
  @IsString()
  @Length(2, 200)
  tradeName?: string;

  @IsOptional()
  @IsString()
  @Length(10, 5000)
  about?: string;
}
