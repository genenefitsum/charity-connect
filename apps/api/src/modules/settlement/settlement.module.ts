import { Module } from '@nestjs/common';
import { OrganizationsModule } from '../organizations/organizations.module';
import { SettlementController } from './settlement.controller';
import { AdminSettlementController } from './admin-settlement.controller';
import { SettlementService } from './settlement.service';
import { SettlementRepository } from './settlement.repository';

/**
 * FM-22 Settlement Modes and Confirmation Follow-up (FR-214 to FR-223). Specification: Chapter 3,
 * Table 3.22. P3 implements the configuration (FR-031, FR-214); the follow-up job and donation
 * routing arrive in P5. Imports OrganizationsModule for the verification gate and staff lookup.
 */
@Module({
  imports: [OrganizationsModule],
  controllers: [SettlementController, AdminSettlementController],
  providers: [SettlementService, SettlementRepository],
  exports: [SettlementService],
})
export class SettlementModule {}
