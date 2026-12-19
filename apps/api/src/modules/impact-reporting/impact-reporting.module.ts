import { Module } from '@nestjs/common';
import { ImpactReportingController } from './impact-reporting.controller';
import { ImpactReportingService } from './impact-reporting.service';
import { ImpactReportingRepository } from './impact-reporting.repository';

/**
 * FM-15 Impact Reporting (FR-147 to FR-154).
 * Specification: Chapter 3, Table 3.15. Arrives in phase P3.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [ImpactReportingController],
  providers: [ImpactReportingService, ImpactReportingRepository],
})
export class ImpactReportingModule {}
