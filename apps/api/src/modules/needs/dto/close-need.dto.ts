import { IsString, Length } from 'class-validator';

/** Body of POST /needs/:id/close (FR-060): close a need early with a recorded reason. */
export class CloseNeedDto {
  @IsString()
  @Length(5, 255)
  reason!: string;
}
