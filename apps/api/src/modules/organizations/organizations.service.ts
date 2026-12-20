import { type ReadStream } from 'node:fs';
import { extname } from 'node:path';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Organization, VerificationDocument, VerificationState } from '@prisma/client';
import { UserRole } from '@charity-connect/shared';
import { AuditLogService } from '../../audit/audit-log.service';
import { FileStorageService, IncomingFile } from '../../common/files/file-storage.service';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { OrganizationsRepository } from './organizations.repository';
import { ApplyOrganizationDto } from './dto/apply-organization.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { DOCUMENT_MAX_BYTES, DOCUMENT_MIME_TYPES } from './organization.constants';

/** A document as returned to a client: never the stored file path. */
export interface SafeDocument {
  id: string;
  documentType: string;
  reviewState: string;
  reviewNote: string | null;
  issuedOn: Date | null;
  expiresOn: Date | null;
}

const EXT_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

/**
 * FM-02 application layer for the organization-facing actions: lodging an application (FR-014),
 * uploading documents (FR-015/FR-016), reading one's own organization, and the mediated retrieval
 * of a legal document (§4.2.1.3). Administrator decisions live in OrganizationVerificationService.
 */
@Injectable()
export class OrganizationsService {
  constructor(
    private readonly repo: OrganizationsRepository,
    private readonly files: FileStorageService,
    private readonly audit: AuditLogService,
  ) {}

  private safeDocument(doc: VerificationDocument): SafeDocument {
    return {
      id: doc.id,
      documentType: doc.documentType,
      reviewState: doc.reviewState,
      reviewNote: doc.reviewNote,
      issuedOn: doc.issuedOn,
      expiresOn: doc.expiresOn,
    };
  }

  /** FR-014, FR-017: lodge an application; the applicant becomes the organization's owner. */
  async apply(userId: string, dto: ApplyOrganizationDto, ip?: string): Promise<Organization> {
    if (await this.repo.findStaffByUserId(userId)) {
      throw new ConflictException('This account already belongs to an organization.');
    }
    if (await this.repo.findByRegistrationNumber(dto.registrationNumber)) {
      throw new ConflictException('An organization with this registration number already exists.');
    }

    const organization = await this.repo.createApplication(userId, {
      legalName: dto.legalName,
      tradeName: dto.tradeName ?? null,
      registrationNumber: dto.registrationNumber,
      tin: dto.tin ?? null,
      region: dto.region,
      city: dto.city,
      about: dto.about,
      contactPhone: dto.contactPhone,
    });

    await this.audit.record({
      actorId: userId,
      action: 'organization.applied',
      targetType: 'organization',
      targetId: organization.id,
      afterValue: { verificationState: organization.verificationState },
      ipAddress: ip ?? null,
    });
    return organization;
  }

  /** The staff membership of the caller, confirming they own the organization they name (I-5). */
  private async requireOwnStaff(userId: string, organizationId: string): Promise<void> {
    const staff = await this.repo.findStaffByUserId(userId);
    if (!staff || staff.organizationId !== organizationId) {
      throw new ForbiddenException('This organization belongs to another account.');
    }
  }

  /** FR-015, FR-016: upload a legal document to a pending dossier. */
  async uploadDocument(
    userId: string,
    organizationId: string,
    dto: UploadDocumentDto,
    file: IncomingFile | undefined,
  ): Promise<SafeDocument> {
    await this.requireOwnStaff(userId, organizationId);
    if (!file) throw new BadRequestException('A document file is required.');

    const org = await this.repo.findById(organizationId);
    if (!org) throw new NotFoundException('Organization not found.');
    if (org.verificationState === VerificationState.REJECTED) {
      throw new ConflictException('A rejected application cannot accept further documents.');
    }

    const filePath = await this.files.save(
      file,
      `org-documents/${organizationId}`,
      DOCUMENT_MIME_TYPES,
      DOCUMENT_MAX_BYTES,
    );
    const doc = await this.repo.addDocument(organizationId, {
      documentType: dto.documentType,
      filePath,
      issuedOn: dto.issuedOn ? new Date(dto.issuedOn) : null,
      expiresOn: dto.expiresOn ? new Date(dto.expiresOn) : null,
    });
    return this.safeDocument(doc);
  }

  /** The caller's own organization with its documents (FR-019 for the organization's own view). */
  async getMyOrganization(userId: string): Promise<Organization & { documents: SafeDocument[] }> {
    const staff = await this.repo.findStaffByUserId(userId);
    if (!staff) throw new NotFoundException('This account does not belong to an organization.');
    const org = await this.repo.findWithDocuments(staff.organizationId);
    if (!org) throw new NotFoundException('Organization not found.');
    return { ...org, documents: org.documents.map((d) => this.safeDocument(d)) };
  }

  /** FM-03 (FR-030, FR-036): amend the caller's own organization profile; record the change. */
  async updateMyProfile(
    userId: string,
    dto: { tradeName?: string; about?: string },
    ip?: string,
  ): Promise<Organization> {
    const staff = await this.repo.findStaffByUserId(userId);
    if (!staff) throw new NotFoundException('This account does not belong to an organization.');
    const before = await this.repo.findById(staff.organizationId);
    const updated = await this.repo.updateProfileFields(staff.organizationId, {
      ...(dto.tradeName !== undefined ? { tradeName: dto.tradeName } : {}),
      ...(dto.about !== undefined ? { about: dto.about } : {}),
    });
    await this.audit.record({
      actorId: userId,
      action: 'organization.profile_updated',
      targetType: 'organization',
      targetId: staff.organizationId,
      beforeValue: { tradeName: before?.tradeName ?? null, about: before?.about ?? null },
      afterValue: { tradeName: updated.tradeName, about: updated.about },
      ipAddress: ip ?? null,
    });
    return updated;
  }

  /** FM-03 (FR-030): set the organization logo from an uploaded image. */
  async setLogo(userId: string, file: IncomingFile | undefined): Promise<Organization> {
    const staff = await this.repo.findStaffByUserId(userId);
    if (!staff) throw new NotFoundException('This account does not belong to an organization.');
    if (!file) throw new BadRequestException('An image file is required.');
    const logoPath = await this.files.save(
      file,
      `org-logos/${staff.organizationId}`,
      ['image/jpeg', 'image/png'],
      5 * 1024 * 1024,
    );
    return this.repo.updateProfileFields(staff.organizationId, { logoPath });
  }

  /**
   * Open a legal document for reading, applying the same two levels of authorisation as any other
   * read (§4.2.1.3): an administrator, or a member of the owning organization. The path is never
   * exposed, so a document cannot be reached by guessing a URL.
   */
  async openDocument(
    user: AuthenticatedUser,
    organizationId: string,
    documentId: string,
  ): Promise<{ stream: ReadStream; mimeType: string }> {
    if (user.role !== UserRole.ADMINISTRATOR) {
      await this.requireOwnStaff(user.id, organizationId);
    }
    const doc = await this.repo.findDocument(organizationId, documentId);
    if (!doc) throw new NotFoundException('Document not found.');
    const mimeType = EXT_MIME[extname(doc.filePath).toLowerCase()] ?? 'application/octet-stream';
    return { stream: this.files.openReadStream(doc.filePath), mimeType };
  }
}
