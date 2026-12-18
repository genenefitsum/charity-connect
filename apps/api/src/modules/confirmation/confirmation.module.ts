import { Module } from '@nestjs/common';
import { ConfirmationController } from './confirmation.controller';
import { ConfirmationService } from './confirmation.service';
import { ConfirmationRepository } from './confirmation.repository';

/**
 * FM-10 Confirmation, Acknowledgement and Receipts (FR-104 to FR-112).
 * Specification: Chapter 3, Table 3.10. Arrives in phase P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [ConfirmationController],
  providers: [ConfirmationService, ConfirmationRepository],
})
export class ConfirmationModule {}
