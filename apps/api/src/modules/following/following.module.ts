import { Module } from '@nestjs/common';
import { FollowingController } from './following.controller';
import { FollowingService } from './following.service';
import { FollowingRepository } from './following.repository';

/**
 * FM-05 Following and Personalised Discovery (FR-044 to FR-055).
 * Specification: Chapter 3, Table 3.5. Arrives in phase P4.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [FollowingController],
  providers: [FollowingService, FollowingRepository],
})
export class FollowingModule {}
