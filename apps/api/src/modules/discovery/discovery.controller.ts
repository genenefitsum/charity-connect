import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../../common/auth/public.decorator';
import { DiscoveryService } from './discovery.service';
import { DiscoveryQueryDto } from './dto/discovery-query.dto';

/**
 * FM-04 discovery under /api/v1/discovery (FR-037 to FR-043). Entirely public: a guest browses
 * verified organizations and open needs without an account (FR-001). Every route validates its
 * query shape and delegates to the service.
 */
@Public()
@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Get('needs')
  needs(@Query() query: DiscoveryQueryDto) {
    return this.discovery.needs(query);
  }

  @Get('organizations')
  organizations(@Query() query: DiscoveryQueryDto) {
    return this.discovery.organizations(query);
  }

  @Get('organizations/:id')
  organizationProfile(@Param('id') id: string) {
    return this.discovery.organizationProfile(id);
  }
}
