import { Body, Controller, Get, Ip, Param, Post } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { ImpactReportingService } from './impact-reporting.service';
import { CreateImpactUpdateDto, CreateProgressUpdateDto } from './dto/create-post.dto';

/**
 * FM-15 endpoints (FR-147 to FR-151). Publishing is limited to organization staff and enforced
 * against the caller's own verified organization in the service (I-1, I-5). Reading an update is
 * public, so it shows on the need and the organization profile to any visitor (FR-149, FR-001).
 */
@Controller()
export class ImpactReportingController {
  constructor(private readonly impact: ImpactReportingService) {}

  @Post('posts/impact')
  @Roles(UserRole.ORG_STAFF)
  publishImpact(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateImpactUpdateDto,
    @Ip() ip: string,
  ) {
    return this.impact.publishImpactUpdate(user.id, dto, ip);
  }

  @Post('posts/progress')
  @Roles(UserRole.ORG_STAFF)
  publishProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProgressUpdateDto,
    @Ip() ip: string,
  ) {
    return this.impact.publishProgressUpdate(user.id, dto, ip);
  }

  @Public()
  @Get('needs/:needId/posts')
  listForNeed(@Param('needId') needId: string) {
    return this.impact.listForNeed(needId);
  }

  @Public()
  @Get('organizations/:organizationId/posts')
  listForOrganization(@Param('organizationId') organizationId: string) {
    return this.impact.listForOrganization(organizationId);
  }
}
