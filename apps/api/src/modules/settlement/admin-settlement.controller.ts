import { Body, Controller, HttpCode, HttpStatus, Ip, Param, Post } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { SettlementService } from './settlement.service';
import { SetSettlementModeDto } from './dto/settlement.dto';

/**
 * FM-22 administrator endpoint (FR-214): set or change an organization's settlement mode. The
 * change, its reason and its time are written to the audit log by the service.
 */
@Roles(UserRole.ADMINISTRATOR)
@Controller('admin/organizations')
export class AdminSettlementController {
  constructor(private readonly settlement: SettlementService) {}

  @Post(':id/settlement-mode')
  @HttpCode(HttpStatus.OK)
  setMode(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SetSettlementModeDto,
    @Ip() ip: string,
  ) {
    return this.settlement.setMode(admin.id, id, dto.mode, dto.reason, ip);
  }
}
