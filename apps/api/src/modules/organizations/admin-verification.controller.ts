import { Body, Controller, Get, HttpCode, HttpStatus, Ip, Param, Post } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { OrganizationVerificationService } from './organization-verification.service';
import {
  ApproveOrganizationDto,
  RejectOrganizationDto,
  RequestDocumentsDto,
  SuspendOrganizationDto,
} from './dto/verification-decision.dto';

/**
 * FM-02 administrator endpoints under /api/v1/admin/organizations (FR-018 to FR-028). Restricted
 * to the administrator role; the panel calls these over the web. Each decision is audited and
 * notified by the service. Read endpoints serve the verification queue and the dossier review.
 */
@Roles(UserRole.ADMINISTRATOR)
@Controller('admin/organizations')
export class AdminVerificationController {
  constructor(private readonly verification: OrganizationVerificationService) {}

  @Get()
  queue() {
    return this.verification.listQueue();
  }

  @Get(':id')
  dossier(@Param('id') id: string) {
    return this.verification.getDossier(id);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  approve(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ApproveOrganizationDto,
    @Ip() ip: string,
  ) {
    return this.verification.approve(id, admin.id, dto.validityMonths, ip);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  reject(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: RejectOrganizationDto,
    @Ip() ip: string,
  ) {
    return this.verification.reject(id, admin.id, dto.reason, ip);
  }

  @Post(':id/request-documents')
  @HttpCode(HttpStatus.OK)
  requestDocuments(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: RequestDocumentsDto,
    @Ip() ip: string,
  ) {
    return this.verification.requestDocuments(id, admin.id, dto.note, ip);
  }

  @Post(':id/suspend')
  @HttpCode(HttpStatus.OK)
  suspend(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SuspendOrganizationDto,
    @Ip() ip: string,
  ) {
    return this.verification.suspend(id, admin.id, dto.reason, ip);
  }

  @Post(':id/reinstate')
  @HttpCode(HttpStatus.OK)
  reinstate(@CurrentUser() admin: AuthenticatedUser, @Param('id') id: string, @Ip() ip: string) {
    return this.verification.reinstate(id, admin.id, ip);
  }
}
