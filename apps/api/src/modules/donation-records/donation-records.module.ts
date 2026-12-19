import { Module } from '@nestjs/common';
import { DonationRecordsController } from './donation-records.controller';
import { DonationRecordsService } from './donation-records.service';
import { DonationRecordsRepository } from './donation-records.repository';

/**
 * FM-11 Donation History and Records Wallet (FR-113 to FR-124).
 * Specification: Chapter 3, Table 3.11. Arrives in phase P5.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [DonationRecordsController],
  providers: [DonationRecordsService, DonationRecordsRepository],
})
export class DonationRecordsModule {}
