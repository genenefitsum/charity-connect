import { Module } from '@nestjs/common';
import { DonationCirclesController } from './donation-circles.controller';
import { DonationCirclesService } from './donation-circles.service';
import { DonationCirclesRepository } from './donation-circles.repository';

/**
 * FM-09 Donation Circles (FR-095 to FR-103).
 * Specification: Chapter 3, Table 3.9. Arrives in phase P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [DonationCirclesController],
  providers: [DonationCirclesService, DonationCirclesRepository],
})
export class DonationCirclesModule {}
