import { IsString, Length, Matches } from 'class-validator';

/** Body of POST /auth/forgot-password (FR-008). Requests a reset code to the confirmed number. */
export class ForgotPasswordDto {
  @Matches(/^\+?[0-9]{9,15}$/, { message: 'phoneNumber must be a valid telephone number.' })
  phoneNumber!: string;
}

/** Body of POST /auth/reset-password (FR-008). Sets a new pass phrase against a valid code. */
export class ResetPasswordDto {
  @Matches(/^\+?[0-9]{9,15}$/, { message: 'phoneNumber must be a valid telephone number.' })
  phoneNumber!: string;

  @IsString()
  @Length(4, 10)
  code!: string;

  @IsString()
  @Length(8, 200)
  newPassword!: string;
}
