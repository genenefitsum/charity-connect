import { Module } from '@nestjs/common';
import { LocaleController } from './locale.controller';
import { LocaleService } from './locale.service';
import { LocaleRepository } from './locale.repository';

/**
 * FM-21 Language, Calendar and Accessibility (FR-204 to FR-213).
 * Specification: Chapter 3, Table 3.21. Arrives in phase P2 and P4.
 *
 * Skeleton: the three-file shape (controller delegates, service holds the rules, repository
 * owns the tables) is fixed now so the module looks the same when its requirements are built.
 */
@Module({
  controllers: [LocaleController],
  providers: [LocaleService, LocaleRepository],
})
export class LocaleModule {}
