import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';

/** POST /admin/organizations/:id/approve (FR-020): verify, setting a validity in months. */
export class ApproveOrganizationDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  validityMonths?: number;
}

/** POST /admin/organizations/:id/reject (FR-021): reject with a reason disclosed to the applicant. */
export class RejectOrganizationDto {
  @IsString()
  @Length(5, 500)
  reason!: string;
}

/** POST /admin/organizations/:id/request-documents (FR-022): return for further documents. */
export class RequestDocumentsDto {
  @IsString()
  @Length(5, 500)
  note!: string;
}

/** POST /admin/organizations/:id/suspend (FR-027): suspend a verified organization with a reason. */
export class SuspendOrganizationDto {
  @IsString()
  @Length(5, 255)
  reason!: string;
}
