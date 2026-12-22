import { Module } from '@nestjs/common';
import { FollowingModule } from '../following/following.module';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryService } from './discovery.service';
import { DiscoveryRepository } from './discovery.repository';

/**
 * FM-04 Discovery and Search (revised Chapter 3, FR-034 to FR-040; Table 3.5).
 *
 * A read-only aggregator over verified organizations, open needs, opportunities and published
 * posts; it owns no table. FollowingModule is imported so the personalised feed (FR-040) can read
 * the subjects a donor follows through FollowingService, rather than the `follows` table it does
 * not own. The audit log (for anonymous zero-result searches) comes from its global module.
 */
@Module({
  imports: [FollowingModule],
  controllers: [DiscoveryController],
  providers: [DiscoveryService, DiscoveryRepository],
})
export class DiscoveryModule {}
