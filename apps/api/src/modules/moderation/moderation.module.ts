import { Module } from '@nestjs/common';
import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';
import { ModerationRepository } from './moderation.repository';

/**
 * FM-19 Reporting, Complaints and Moderation (FR-188 to FR-195).
 * Specification: Chapter 3, Table 3.19. Arrives in phase P3.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [ModerationController],
  providers: [ModerationService, ModerationRepository],
})
export class ModerationModule {}
