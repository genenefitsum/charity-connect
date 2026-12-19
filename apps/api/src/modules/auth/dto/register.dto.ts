import { IsBoolean, IsEmail, IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';
import { SUPPORTED_LOCALES, SupportedLocale } from '@charity-connect/shared';

/** Body of POST /auth/register (FR-002). A donor registers with a name, a number and a password. */
export class RegisterDto {
  @IsString()
  @Length(1, 120)
  displayName!: string;

  @Matches(/^\+?[0-9]{9,15}$/, { message: 'phoneNumber must be a valid telephone number.' })
  phoneNumber!: string;

  @IsOptional()
  @IsEmail()
  @Length(1, 120)
  email?: string;

  @IsString()
  @Length(8, 200)
  password!: string;

  @IsOptional()
  @IsIn(SUPPORTED_LOCALES)
  locale?: SupportedLocale;

  /** FR-013: the donor's default anonymity preference, applied to each new donation. */
  @IsOptional()
  @IsBoolean()
  anonymousByDefault?: boolean;
}
