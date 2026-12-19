import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Ip, Patch } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { AuthService, SafeUser } from './auth.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

/**
 * FM-01 self-service profile under /api/v1/me (FR-009, FR-012, FR-013). Every route requires a
 * signed-in caller (the global JWT guard) and acts only on that caller's own account, so no
 * ownership check beyond the token identity is needed here.
 */
@Controller('me')
export class MeController {
  constructor(private readonly auth: AuthService) {}

  @Get()
  getProfile(@CurrentUser() user: AuthenticatedUser): Promise<SafeUser> {
    return this.auth.getProfile(user.id);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<SafeUser> {
    return this.auth.updateProfile(user.id, dto);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  deactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
  ): Promise<{ deactivated: true }> {
    return this.auth.deactivate(user.id, ip);
  }
}
