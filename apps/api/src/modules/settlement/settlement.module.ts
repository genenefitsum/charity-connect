import { Module } from '@nestjs/common';
import { SettlementController } from './settlement.controller';
import { SettlementService } from './settlement.service';
import { SettlementRepository } from './settlement.repository';

/**
 * FM-22 Settlement Modes and Confirmation Follow-up (FR-214 to FR-223).
 * Specification: Chapter 3, Table 3.22. Arrives in phase P3 and P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [SettlementController],
  providers: [SettlementService, SettlementRepository],
})
export class SettlementModule {}
