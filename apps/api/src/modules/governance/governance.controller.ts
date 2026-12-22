import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { GovernanceService } from './governance.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

/**
 * FM-20 administration endpoints under /api/v1/admin (FR-199, FR-200, FR-202). Restricted to the
 * administrator role, except the public category list that the clients read to populate pickers.
 */
@Controller('admin')
export class GovernanceController {
  constructor(private readonly governance: GovernanceService) {}

  @Get('dashboard')
  @Roles(UserRole.ADMINISTRATOR)
  dashboard() {
    return this.governance.dashboard();
  }

  @Get('audit-log')
  @Roles(UserRole.ADMINISTRATOR)
  auditLog(@Query('limit') limit?: string, @Query('before') before?: string) {
    return this.governance.listAudit(limit ? Number(limit) : undefined, before);
  }

  @Post('categories')
  @Roles(UserRole.ADMINISTRATOR)
  createCategory(@CurrentUser() admin: AuthenticatedUser, @Body() dto: CreateCategoryDto) {
    return this.governance.createCategory(admin.id, dto);
  }

  @Patch('categories/:id')
  @Roles(UserRole.ADMINISTRATOR)
  updateCategory(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.governance.updateCategory(admin.id, id, dto);
  }
}

/**
 * The cause categories, readable without an account so clients can show them in discovery and
 * registration pickers (FR-199 read side, FR-001).
 */
@Controller('categories')
export class CategoriesController {
  constructor(private readonly governance: GovernanceService) {}

  @Public()
  @Get()
  list() {
    return this.governance.listCategories();
  }
}
