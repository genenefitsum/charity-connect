import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { NeedsModule } from '../needs/needs.module';
import { ImpactReportingModule } from '../impact-reporting/impact-reporting.module';
import { ReportsController, AdminModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';
import { ModerationRepository } from './moderation.repository';

/**
 * FM-19 Reporting, Complaints and Moderation (FR-188 to FR-195). Specification: Chapter 3,
 * Table 3.19. Imports the organizations, needs and impact modules so an upheld report can
 * suspend an organization, withdraw a need or hide a post through their services (FR-193).
 */
@Module({
  imports: [OrganizationsModule, NeedsModule, ImpactReportingModule],
  controllers: [ReportsController, AdminModerationController],
  providers: [ModerationService, ModerationRepository],
})
export class ModerationModule {}
