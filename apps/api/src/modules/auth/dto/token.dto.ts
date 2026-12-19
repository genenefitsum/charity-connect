import { IsString, Length } from 'class-validator';

/** Body of POST /auth/refresh (FR-006) and POST /auth/logout (FR-007): carries a refresh token. */
export class RefreshTokenDto {
  @IsString()
  @Length(1, 512)
  refreshToken!: string;
}
