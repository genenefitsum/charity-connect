import { IsString, Length } from 'class-validator';

/** Body of POST /auth/change-password (FR-010). The current pass phrase must be re-entered. */
export class ChangePasswordDto {
  @IsString()
  @Length(1, 200)
  currentPassword!: string;

  @IsString()
  @Length(8, 200)
  newPassword!: string;
}
