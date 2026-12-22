import { Module } from '@nestjs/common';
import { FollowingController } from './following.controller';
import { FollowingService } from './following.service';
import { FollowingRepository } from './following.repository';

/**
 * FM-05 Following and Personalised Discovery (revised Chapter 3, FR-041 to FR-043; Table 3.6).
 * A registered donor follows an organization or a cause category, lists each and unfollows.
 *
 * FollowingService is exported because the personalised feed (FR-040) belongs to FM-04 Discovery
 * but is drawn from what a donor follows: DiscoveryModule reads the followed subject ids through
 * this service rather than reaching into the `follows` table it does not own (Chapter 4 §4.1).
 */
@Module({
  controllers: [FollowingController],
  providers: [FollowingService, FollowingRepository],
  exports: [FollowingService],
})
export class FollowingModule {}
