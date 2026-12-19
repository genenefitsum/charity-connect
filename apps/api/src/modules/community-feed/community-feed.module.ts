import { Module } from '@nestjs/common';
import { CommunityFeedController } from './community-feed.controller';
import { CommunityFeedService } from './community-feed.service';
import { CommunityFeedRepository } from './community-feed.repository';

/**
 * FM-16 Community Feed (FR-155 to FR-160).
 * Specification: Chapter 3, Table 3.16. Arrives in phase P4.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [CommunityFeedController],
  providers: [CommunityFeedService, CommunityFeedRepository],
})
export class CommunityFeedModule {}
