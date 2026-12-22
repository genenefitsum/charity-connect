import { Controller, Get, Query } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Public } from '../../common/auth/public.decorator';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { CommunityFeedService } from './community-feed.service';
import { CommunityFeedQueryDto } from './dto/community-feed-query.dto';

/**
 * FM-17 community feed under /api/v1/community-feed (revised Chapter 3, FR-156). The whole feed is
 * public, so a guest may read the posts of verified organizations (FR-001). The `following`
 * variant belongs to a signed-in donor and is narrowed to what that donor follows. The controller
 * validates shape and delegates; it holds no rule of the domain.
 */
@Controller('community-feed')
export class CommunityFeedController {
  constructor(private readonly feed: CommunityFeedService) {}

  @Public()
  @Get()
  all(@Query() query: CommunityFeedQueryDto) {
    return this.feed.feed(query);
  }

  @Roles(UserRole.DONOR)
  @Get('following')
  following(@CurrentUser() user: AuthenticatedUser, @Query() query: CommunityFeedQueryDto) {
    return this.feed.followingFeed(user.id, query);
  }
}
