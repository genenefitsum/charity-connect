import { Controller, Get, Param, Query } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Public } from '../../common/auth/public.decorator';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { DiscoveryService } from './discovery.service';
import { DiscoveryQueryDto } from './dto/discovery-query.dto';
import { FeedQueryDto } from './dto/feed-query.dto';

/**
 * FM-04 discovery under /api/v1/discovery (revised Chapter 3, FR-034 to FR-040). The browsing
 * routes are public: a guest lists verified organizations and open needs without an account
 * (FR-001). The one exception is the personalised feed (FR-040), which belongs to a signed-in
 * donor. Every route validates its query shape and delegates to the service.
 */
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Public()
  @Get('needs')
  needs(@Query() query: DiscoveryQueryDto) {
    return this.discovery.needs(query);
  }

  @Public()
  @Get('organizations')
  organizations(@Query() query: DiscoveryQueryDto) {
    return this.discovery.organizations(query);
  }

  @Public()
  @Get('organizations/:id')
  organizationProfile(@Param('id') id: string) {
    return this.discovery.organizationProfile(id);
  }

  /** FR-040: the signed-in donor's personalised feed, drawn from what they follow. */
  @Roles(UserRole.DONOR)
  @Get('feed')
  feed(@CurrentUser() user: AuthenticatedUser, @Query() query: FeedQueryDto) {
    return this.discovery.personalFeed(user.id, query.page, query.pageSize);
  }
}
