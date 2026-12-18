import { Module } from '@nestjs/common';
import { GovernanceController } from './governance.controller';
import { GovernanceService } from './governance.service';
import { GovernanceRepository } from './governance.repository';

/**
 * FM-20 Administration and Platform Governance (FR-196 to FR-203).
 * Specification: Chapter 3, Table 3.20. Arrives in phase P3.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [GovernanceController],
  providers: [GovernanceService, GovernanceRepository],
})
export class GovernanceModule {}
