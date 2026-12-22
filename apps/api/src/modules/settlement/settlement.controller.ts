import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { SettlementService } from './settlement.service';
import { AddChannelDto, UpdateSettlementProfileDto } from './dto/settlement.dto';

/**
 * FM-22 organization-facing settlement configuration under /api/v1/settlement (FR-031). Every
 * route acts on the caller's own verified organization, resolved from the token in the service;
 * the mode itself is administrator-controlled (see AdminSettlementController).
 */
@Roles(UserRole.ORG_STAFF)
@Controller('settlement')
export class SettlementController {
  constructor(private readonly settlement: SettlementService) {}

  @Get('me')
  getMine(@CurrentUser() user: AuthenticatedUser) {
    return this.settlement.getMyProfile(user.id);
  }

  @Put('me')
  updateMine(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateSettlementProfileDto) {
    return this.settlement.updateMyProfile(user.id, dto);
  }

  @Post('me/channels')
  addChannel(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddChannelDto) {
    return this.settlement.addChannel(user.id, dto);
  }

  @Delete('me/channels/:channelId')
  removeChannel(@CurrentUser() user: AuthenticatedUser, @Param('channelId') channelId: string) {
    return this.settlement.removeChannel(user.id, channelId);
  }
}
