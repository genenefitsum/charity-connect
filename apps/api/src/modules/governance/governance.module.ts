import { Module } from '@nestjs/common';
import { CategoriesController, GovernanceController } from './governance.controller';
import { GovernanceService } from './governance.service';
import { GovernanceRepository } from './governance.repository';

/**
 * FM-20 Administration and Platform Governance (FR-196 to FR-203). Specification: Chapter 3,
 * Table 3.20. Implements the dashboard, the read-only audit view and category reference data;
 * the deferred parts (admin sub-roles, announcements, regions/cities/units, export) are in
 * ADR 0005. The audit log and other reads come from the global modules and Prisma.
 */
@Module({
  controllers: [GovernanceController, CategoriesController],
  providers: [GovernanceService, GovernanceRepository],
})
export class GovernanceModule {}
