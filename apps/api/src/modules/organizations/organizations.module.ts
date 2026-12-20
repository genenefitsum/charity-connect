import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { AdminVerificationController } from './admin-verification.controller';
import { OrganizationsService } from './organizations.service';
import { OrganizationsRepository } from './organizations.repository';
import { OrganizationVerificationService } from './organization-verification.service';

/**
 * FM-02 Organization Registration and Verification (FR-014 to FR-029).
 * Specification: Chapter 3, Table 3.2.
 *
 * Exports OrganizationVerificationService so the publishing and donation services enforce the
 * verification gate (invariant I-1) through this one boundary rather than re-checking it.
 * The file store, notifications and audit log come from their global modules.
 */
@Module({
  controllers: [OrganizationsController, AdminVerificationController],
  providers: [OrganizationsService, OrganizationsRepository, OrganizationVerificationService],
  exports: [OrganizationVerificationService],
})
export class OrganizationsModule {}
