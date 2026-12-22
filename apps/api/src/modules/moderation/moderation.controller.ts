import { Body, Controller, Get, HttpCode, HttpStatus, Ip, Param, Post } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { ModerationService } from './moderation.service';
import { CreateReportDto, ResolveReportDto } from './dto/moderation.dto';

/**
 * FM-19 reporting under /api/v1/reports (FR-188 to FR-190). A signed-in user raises a report; the
 * schema requires a reporter, so an account is needed (the guest aspect of FR-188 is noted in
 * ADR 0005). The response carries the tracking reference.
 */
@Controller('reports')
export class ReportsController {
  constructor(private readonly moderation: ModerationService) {}

  @Post()
  report(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateReportDto, @Ip() ip: string) {
    return this.moderation.report(user.id, dto, ip);
  }
}

/**
 * FM-19 administrator moderation under /api/v1/admin/reports (FR-191 to FR-195): the queue, a
 * single report, and its resolution with an optional outcome act.
 */
@Roles(UserRole.ADMINISTRATOR)
@Controller('admin/reports')
export class AdminModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Get()
  queue() {
    return this.moderation.listQueue();
  }

  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.moderation.getOne(id);
  }

  @Post(':id/resolve')
  @HttpCode(HttpStatus.OK)
  resolve(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ResolveReportDto,
    @Ip() ip: string,
  ) {
    return this.moderation.resolve(admin.id, id, dto, ip);
  }
}
