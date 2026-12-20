import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { NeedsModule } from '../needs/needs.module';
import { ImpactReportingController } from './impact-reporting.controller';
import { ImpactReportingService } from './impact-reporting.service';
import { ImpactReportingRepository } from './impact-reporting.repository';

/**
 * FM-15 Impact Reporting (FR-147 to FR-154). Specification: Chapter 3, Table 3.15.
 *
 * Imports OrganizationsModule (verification gate) and NeedsModule (to read the need an update
 * reports on and check its state). Notifications and audit come from their global modules.
 */
@Module({
  imports: [OrganizationsModule, NeedsModule],
  controllers: [ImpactReportingController],
  providers: [ImpactReportingService, ImpactReportingRepository],
  exports: [ImpactReportingService],
})
export class ImpactReportingModule {}
