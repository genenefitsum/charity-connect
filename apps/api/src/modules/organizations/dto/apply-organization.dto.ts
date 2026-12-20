import { IsOptional, IsString, Length, Matches } from 'class-validator';

/**
 * Body of POST /organizations (FR-014). Carries the particulars that have a column in Table 4.10;
 * the certificate and supporting documents are uploaded separately (FR-015). Particulars without
 * a column (cause category, physical address, contact person, contact email) are not accepted
 * here rather than being forced into an unrelated field.
 */
export class ApplyOrganizationDto {
  @IsString()
  @Length(2, 200)
  legalName!: string;

  @IsOptional()
  @IsString()
  @Length(2, 200)
  tradeName?: string;

  @IsString()
  @Length(2, 60)
  registrationNumber!: string;

  @IsOptional()
  @IsString()
  @Length(2, 20)
  tin?: string;

  @IsString()
  @Length(2, 80)
  region!: string;

  @IsString()
  @Length(2, 80)
  city!: string;

  @IsString()
  @Length(10, 5000)
  about!: string;

  @Matches(/^\+?[0-9]{9,15}$/, { message: 'contactPhone must be a valid telephone number.' })
  contactPhone!: string;
}
