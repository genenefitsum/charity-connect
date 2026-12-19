import { IsString, Length, Matches } from 'class-validator';

/** Body of POST /auth/verify-code (FR-005). Confirms ownership of the number with the code. */
export class VerifyCodeDto {
  @Matches(/^\+?[0-9]{9,15}$/, { message: 'phoneNumber must be a valid telephone number.' })
  phoneNumber!: string;

  @IsString()
  @Length(4, 10)
  code!: string;
}
