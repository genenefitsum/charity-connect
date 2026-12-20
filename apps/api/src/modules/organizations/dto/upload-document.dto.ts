import { IsEnum, IsOptional, IsDateString } from 'class-validator';
import { DocumentType } from '@prisma/client';

/**
 * The non-file fields of POST /organizations/:id/documents (FR-015). The file itself arrives as
 * multipart form data and is validated by the file store; these fields describe it.
 */
export class UploadDocumentDto {
  @IsEnum(DocumentType)
  documentType!: DocumentType;

  @IsOptional()
  @IsDateString()
  issuedOn?: string;

  @IsOptional()
  @IsDateString()
  expiresOn?: string;
}
