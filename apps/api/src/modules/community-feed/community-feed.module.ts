import { Module } from '@nestjs/common';
import { FollowingModule } from '../following/following.module';
import { CommunityFeedController } from './community-feed.controller';
import { CommunityFeedService } from './community-feed.service';
import { CommunityFeedRepository } from './community-feed.repository';

/**
 * FM-17 Impact Reporting and Community Feed — community-feed half (revised Chapter 3, FR-156;
 * Table 3.18). The impact-report half (FR-151 to FR-153, FR-157, FR-158) lives in the
 * `impact-reporting` module; the revised chapter merges the two, but the folders are kept (ADR
 * 0006). FollowingModule is imported so the followed-feed variant can read a donor's follows
 * through FollowingService rather than the `follows` table it does not own.
 */
@Module({
  imports: [FollowingModule],
  controllers: [CommunityFeedController],
  providers: [CommunityFeedService, CommunityFeedRepository],
})
export class CommunityFeedModule {}
