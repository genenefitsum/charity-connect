import { Injectable } from '@nestjs/common';
import {
  DocumentReviewState,
  DocumentType,
  Organization,
  OrganizationStaff,
  Prisma,
  StaffRole,
  UserRole,
  VerificationDocument,
  VerificationState,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** The columned particulars of an application (FR-014). */
export interface ApplicationData {
  legalName: string;
  tradeName: string | null;
  registrationNumber: string;
  tin: string | null;
  region: string;
  city: string;
  about: string;
  contactPhone: string;
}

/**
 * FM-02 data access. Owns organizations, organization_staff and verification_documents
 * (Chapter 4 Table 4.2). Reaches the users table (to promote an applicant to org_staff) through
 * Prisma within one transaction, since account role is part of lodging an application.
 */
@Injectable()
export class OrganizationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<Organization | null> {
    return this.prisma.organization.findUnique({ where: { id } });
  }

  findWithDocuments(
    id: string,
  ): Promise<(Organization & { documents: VerificationDocument[] }) | null> {
    return this.prisma.organization.findUnique({ where: { id }, include: { documents: true } });
  }

  findByRegistrationNumber(registrationNumber: string): Promise<Organization | null> {
    return this.prisma.organization.findUnique({ where: { registrationNumber } });
  }

  findStaffByUserId(userId: string): Promise<OrganizationStaff | null> {
    return this.prisma.organizationStaff.findUnique({ where: { userId } });
  }

  /** The owner account of an organization, for addressing outcome notices (FR-024). */
  findOwnerUser(
    organizationId: string,
  ): Promise<{ userId: string; email: string | null; displayName: string; locale: string } | null> {
    return this.prisma.organizationStaff
      .findFirst({
        where: { organizationId, staffRole: StaffRole.OWNER },
        include: { user: { select: { id: true, email: true, displayName: true, locale: true } } },
      })
      .then((staff) =>
        staff
          ? {
              userId: staff.user.id,
              email: staff.user.email,
              displayName: staff.user.displayName,
              locale: staff.user.locale,
            }
          : null,
      );
  }

  countDocuments(organizationId: string): Promise<number> {
    return this.prisma.verificationDocument.count({ where: { organizationId } });
  }

  findDocument(organizationId: string, documentId: string): Promise<VerificationDocument | null> {
    return this.prisma.verificationDocument.findFirst({
      where: { id: documentId, organizationId },
    });
  }

  /** The verification queue (FR-018): applications not yet decided, oldest first. */
  listByState(state: VerificationState): Promise<Organization[]> {
    return this.prisma.organization.findMany({
      where: { verificationState: state },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Verified organizations whose validity has lapsed, for the revalidation job (FR-029). */
  listExpired(asOf: Date): Promise<Organization[]> {
    return this.prisma.organization.findMany({
      where: {
        verificationState: VerificationState.VERIFIED,
        verifiedUntil: { not: null, lt: asOf },
      },
    });
  }

  /**
   * Lodge an application (FR-017): create the organization PENDING, enrol the applicant as its
   * owner, and promote their account to org_staff — all in one transaction.
   */
  createApplication(ownerUserId: string, data: ApplicationData): Promise<Organization> {
    return this.prisma.$transaction(async (tx) => {
      const organization = await tx.organization.create({
        data: { ...data, verificationState: VerificationState.PENDING },
      });
      await tx.organizationStaff.create({
        data: {
          userId: ownerUserId,
          organizationId: organization.id,
          staffRole: StaffRole.OWNER,
          invitedAt: new Date(),
          acceptedAt: new Date(),
        },
      });
      await tx.user.update({ where: { id: ownerUserId }, data: { role: UserRole.ORG_STAFF } });
      return organization;
    });
  }

  addDocument(
    organizationId: string,
    data: {
      documentType: DocumentType;
      filePath: string;
      issuedOn: Date | null;
      expiresOn: Date | null;
    },
  ): Promise<VerificationDocument> {
    return this.prisma.verificationDocument.create({
      data: { organizationId, ...data, reviewState: DocumentReviewState.AWAITING_REVIEW },
    });
  }

  /** Mark every document of an organization returned for correction (FR-022). */
  returnDocuments(
    organizationId: string,
    note: string,
    reviewedBy: string,
  ): Promise<Prisma.BatchPayload> {
    return this.prisma.verificationDocument.updateMany({
      where: { organizationId },
      data: {
        reviewState: DocumentReviewState.REJECTED,
        reviewNote: note,
        reviewedBy,
        reviewedAt: new Date(),
      },
    });
  }

  updateVerification(
    organizationId: string,
    data: {
      verificationState: VerificationState;
      verifiedUntil?: Date | null;
      suspensionReason?: string | null;
    },
  ): Promise<Organization> {
    return this.prisma.organization.update({ where: { id: organizationId }, data });
  }

  /** FM-03 (FR-030): amend the columned profile fields. */
  updateProfileFields(
    organizationId: string,
    data: { tradeName?: string | null; about?: string; logoPath?: string },
  ): Promise<Organization> {
    return this.prisma.organization.update({ where: { id: organizationId }, data });
  }
}
