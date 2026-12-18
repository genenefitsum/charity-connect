import { Module } from '@nestjs/common';
import { MonetaryDonationsController } from './monetary-donations.controller';
import { MonetaryDonationsService } from './monetary-donations.service';
import { MonetaryDonationsRepository } from './monetary-donations.repository';

/**
 * FM-07 Monetary Donation (FR-066 to FR-084).
 * Specification: Chapter 3, Table 3.7. Arrives in phase P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [MonetaryDonationsController],
  providers: [MonetaryDonationsService, MonetaryDonationsRepository],
})
export class MonetaryDonationsModule {}
