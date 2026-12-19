import { IsOptional, IsString, Length, Matches } from 'class-validator';

/** Body of POST /auth/login (FR-006). Authenticates a registered user by number and password. */
export class LoginDto {
  @Matches(/^\+?[0-9]{9,15}$/, { message: 'phoneNumber must be a valid telephone number.' })
  phoneNumber!: string;

  @IsString()
  @Length(1, 200)
  password!: string;

  /** Optional label for the device the refresh token is bound to (FR-007). */
  @IsOptional()
  @IsString()
  @Length(1, 120)
  deviceLabel?: string;
}
