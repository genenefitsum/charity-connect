import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { OwnershipGuard } from '../../common/auth/ownership.guard';
import { CheckOwnership } from '../../common/auth/ownership.decorator';
import { NeedsService } from './needs.service';
import { CreateNeedDto } from './dto/create-need.dto';
import { UpdateNeedDto } from './dto/update-need.dto';
import { CloseNeedDto } from './dto/close-need.dto';

/**
 * FM-06 endpoints under /api/v1/needs. Publishing and mutation are limited to organization staff
 * (@Roles) and to the organization that owns the need (@CheckOwnership re-reads the row, I-5). A
 * single need is public to read; the discovery feed and its filters arrive with FM-04 in P4.
 */
@Controller('needs')
export class NeedsController {
  constructor(private readonly needs: NeedsService) {}

  @Post()
  @Roles(UserRole.ORG_STAFF)
  publish(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateNeedDto, @Ip() ip: string) {
    return this.needs.publish(user.id, dto, ip);
  }

  @Get('mine')
  @Roles(UserRole.ORG_STAFF)
  listMine(@CurrentUser() user: AuthenticatedUser) {
    return this.needs.listMine(user.id);
  }

  @Public()
  @Get(':id')
  getOne(@Param('id') id: string) {
    return this.needs.getOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ORG_STAFF)
  @UseGuards(OwnershipGuard)
  @CheckOwnership({ model: 'need', owner: 'organization' })
  amend(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateNeedDto,
    @Ip() ip: string,
  ) {
    return this.needs.amend(user.id, id, dto, ip);
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ORG_STAFF)
  @UseGuards(OwnershipGuard)
  @CheckOwnership({ model: 'need', owner: 'organization' })
  close(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: CloseNeedDto,
    @Ip() ip: string,
  ) {
    return this.needs.close(user.id, id, dto.reason, ip);
  }

  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ORG_STAFF)
  @UseGuards(OwnershipGuard)
  @CheckOwnership({ model: 'need', owner: 'organization' })
  archive(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Ip() ip: string) {
    return this.needs.archive(user.id, id, ip);
  }

  @Delete(':id')
  @Roles(UserRole.ORG_STAFF)
  @UseGuards(OwnershipGuard)
  @CheckOwnership({ model: 'need', owner: 'organization' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Ip() ip: string) {
    return this.needs.remove(user.id, id, ip);
  }
}
