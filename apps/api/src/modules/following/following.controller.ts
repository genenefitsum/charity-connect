import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { FollowingService } from './following.service';
import { FollowDto, FOLLOWABLE_SUBJECTS, FollowableSubject } from './dto/follow.dto';
import { FollowingQueryDto } from './dto/following-query.dto';

/**
 * FM-05 endpoints under /api/v1/following (revised Chapter 3, FR-041 to FR-043). Following is a
 * registered donor's act, so every route requires a donor token (@Roles). A follow is keyed to
 * the authenticated donor from the token, never to an id in the path or body (invariant I-5): a
 * donor can only ever create, list or remove their own follows. The controller validates shape
 * and delegates; it holds no rule of the domain.
 */
@Controller('following')
@Roles(UserRole.DONOR)
export class FollowingController {
  constructor(private readonly following: FollowingService) {}

  @Post()
  follow(@CurrentUser() user: AuthenticatedUser, @Body() dto: FollowDto) {
    return this.following.follow(user.id, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: FollowingQueryDto) {
    return this.following.list(user.id, query);
  }

  @Delete(':subjectType/:subjectId')
  @HttpCode(HttpStatus.OK)
  unfollow(
    @CurrentUser() user: AuthenticatedUser,
    @Param('subjectType') subjectType: string,
    @Param('subjectId') subjectId: string,
  ) {
    return this.following.unfollow(user.id, this.asFollowable(subjectType), subjectId);
  }

  /** Accepts only the two followable kinds; anything else is a 400, not a silent miss. */
  private asFollowable(value: string): FollowableSubject {
    if ((FOLLOWABLE_SUBJECTS as readonly string[]).includes(value)) {
      return value as FollowableSubject;
    }
    throw new BadRequestException(
      `subjectType must be one of: ${FOLLOWABLE_SUBJECTS.join(', ')} (received ${value}).`,
    );
  }
}
