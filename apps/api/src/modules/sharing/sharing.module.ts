import { Module } from '@nestjs/common';
import { SharingController } from './sharing.controller';
import { SharingService } from './sharing.service';
import { SharingRepository } from './sharing.repository';

/**
 * FM-17 Sharing and Amplification (FR-161 to FR-174).
 * Specification: Chapter 3, Table 3.17. Arrives in phase P4.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [SharingController],
  providers: [SharingService, SharingRepository],
})
export class SharingModule {}
